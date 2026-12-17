import { PrismaService } from '../../prisma/prisma.service';

import { RefreshTokensRepository } from './refresh-tokens.repository';

interface PrismaMock {
  refreshToken: {
    create: jest.Mock;
    updateMany: jest.Mock;
    findUnique: jest.Mock;
    groupBy: jest.Mock;
  };
  $transaction: jest.Mock;
}

interface TransactionMock {
  refreshToken: {
    create: jest.Mock;
    updateMany: jest.Mock;
  };
}

const expiresAt = new Date('2026-12-24T00:00:00.000Z');
const tokenHash = 'a'.repeat(64);

describe('RefreshTokensRepository', () => {
  let prisma: PrismaMock;
  let transaction: TransactionMock;
  let repository: RefreshTokensRepository;

  beforeEach(() => {
    transaction = {
      refreshToken: {
        create: jest.fn().mockResolvedValue({ id: 's2', familyId: 'f1' }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };

    prisma = {
      refreshToken: {
        create: jest.fn().mockResolvedValue({ id: 's1', familyId: 'f1' }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUnique: jest.fn(),
        groupBy: jest.fn().mockResolvedValue([]),
      },
      $transaction: jest.fn((callback: (client: TransactionMock) => unknown) =>
        callback(transaction)
      ),
    };
    repository = new RefreshTokensRepository(prisma as unknown as PrismaService);
  });

  it('stores only the hash and returns the session identity', async () => {
    const result = await repository.create({
      userId: 'u1',
      tokenHash,
      expiresAt,
      userAgent: 'jest-agent',
      ipAddress: '127.0.0.1',
    });

    expect(prisma.refreshToken.create).toHaveBeenCalledWith({
      data: {
        userId: 'u1',
        tokenHash,
        expiresAt,
        userAgent: 'jest-agent',
        ipAddress: '127.0.0.1',
      },
      select: { id: true, familyId: true },
    });
    expect(result).toEqual({ id: 's1', familyId: 'f1' });
  });

  it('links a rotation parent and family when supplied', async () => {
    await repository.create({
      userId: 'u1',
      tokenHash,
      expiresAt,
      userAgent: null,
      ipAddress: null,
      familyId: 'f1',
      parentTokenId: 's1',
    });

    const args = prisma.refreshToken.create.mock.calls[0][0] as { data: Record<string, unknown> };

    expect(args.data.familyId).toBe('f1');
    expect(args.data.parentTokenId).toBe('s1');
  });

  it('omits optional relations when they are not supplied', async () => {
    await repository.create({
      userId: 'u1',
      tokenHash,
      expiresAt,
      userAgent: null,
      ipAddress: null,
    });

    const args = prisma.refreshToken.create.mock.calls[0][0] as { data: Record<string, unknown> };

    expect(args.data.familyId).toBeUndefined();
    expect(args.data.parentTokenId).toBeUndefined();
  });

  it('revokes only a live session matching the hash', async () => {
    const at = new Date('2026-12-17T10:00:00.000Z');

    await expect(repository.revokeByHash(tokenHash, 'LOGOUT', at)).resolves.toBe(true);

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: at, revokedReason: 'LOGOUT' },
    });
  });

  it('reports false when the session was already revoked', async () => {
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 0 });

    await expect(repository.revokeByHash(tokenHash, 'LOGOUT')).resolves.toBe(false);
  });

  it('revokes every live session of a user and returns the count', async () => {
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 3 });

    await expect(repository.revokeAllForUser('u1', 'LOGOUT_ALL')).resolves.toBe(3);

    const args = prisma.refreshToken.updateMany.mock.calls[0][0] as {
      where: Record<string, unknown>;
      data: Record<string, unknown>;
    };

    expect(args.where).toEqual({ userId: 'u1', revokedAt: null });
    expect(args.data.revokedReason).toBe('LOGOUT_ALL');
    expect(args.data.revokedAt).toBeInstanceOf(Date);
  });

  it('truncates an over-long revocation reason to the column width', async () => {
    await repository.revokeAllForUser('u1', 'X'.repeat(80));

    const args = prisma.refreshToken.updateMany.mock.calls[0][0] as {
      data: { revokedReason: string };
    };

    expect(args.data.revokedReason).toHaveLength(50);
  });

  it('finds a session by hash together with the owner state', async () => {
    const record = {
      id: 's1',
      userId: 'u1',
      familyId: 'f1',
      expiresAt,
      revokedAt: null,
      user: { isActive: true, deletedAt: null },
    };
    prisma.refreshToken.findUnique.mockResolvedValue(record);

    await expect(repository.findByHash(tokenHash)).resolves.toEqual(record);

    expect(prisma.refreshToken.findUnique).toHaveBeenCalledWith({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        familyId: true,
        expiresAt: true,
        revokedAt: true,
        user: { select: { isActive: true, deletedAt: true } },
      },
    });
  });

  it('rotates atomically: consumes the current token and links the successor', async () => {
    const at = new Date('2026-12-17T10:00:00.000Z');
    const nextHash = 'b'.repeat(64);

    const result = await repository.rotate(
      {
        currentId: 's1',
        userId: 'u1',
        familyId: 'f1',
        tokenHash: nextHash,
        expiresAt,
        userAgent: 'agent',
        ipAddress: '127.0.0.1',
      },
      at
    );

    expect(result).toEqual({ id: 's2', familyId: 'f1' });
    expect(transaction.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { id: 's1', revokedAt: null },
      data: { revokedAt: at, revokedReason: 'ROTATED' },
    });
    expect(transaction.refreshToken.create).toHaveBeenCalledWith({
      data: {
        userId: 'u1',
        familyId: 'f1',
        parentTokenId: 's1',
        tokenHash: nextHash,
        expiresAt,
        userAgent: 'agent',
        ipAddress: '127.0.0.1',
      },
      select: { id: true, familyId: true },
    });
  });

  it('does not issue a successor when the token was already consumed', async () => {
    transaction.refreshToken.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      repository.rotate({
        currentId: 's1',
        userId: 'u1',
        familyId: 'f1',
        tokenHash: 'b'.repeat(64),
        expiresAt,
        userAgent: null,
        ipAddress: null,
      })
    ).resolves.toBeNull();

    expect(transaction.refreshToken.create).not.toHaveBeenCalled();
  });

  it('revokes families beyond the approved device limit', async () => {
    prisma.refreshToken.groupBy.mockResolvedValue(
      ['f6', 'f5', 'f4', 'f3', 'f2', 'f1'].map((familyId) => ({
        familyId,
        _min: { createdAt: new Date() },
      }))
    );
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 2 });

    await expect(repository.enforceFamilyLimit('u1', 5)).resolves.toBe(2);

    const args = prisma.refreshToken.updateMany.mock.calls[0][0] as {
      where: { userId: string; familyId: { in: string[] }; revokedAt: null };
      data: { revokedReason: string };
    };

    expect(args.where).toEqual({ userId: 'u1', familyId: { in: ['f1'] }, revokedAt: null });
    expect(args.data.revokedReason).toBe('SESSION_LIMIT');
  });

  it('revokes every still-active member of a family', async () => {
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 2 });
    const at = new Date('2026-12-17T10:00:00.000Z');

    await expect(repository.revokeFamily('f1', 'REUSE_DETECTED', at)).resolves.toBe(2);

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { familyId: 'f1', revokedAt: null },
      data: { revokedAt: at, revokedReason: 'REUSE_DETECTED' },
    });
  });

  it('does nothing while the family count is within the limit', async () => {
    prisma.refreshToken.groupBy.mockResolvedValue(
      ['f5', 'f4', 'f3', 'f2', 'f1'].map((familyId) => ({
        familyId,
        _min: { createdAt: new Date() },
      }))
    );

    await expect(repository.enforceFamilyLimit('u1', 5)).resolves.toBe(0);
    expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });
});
