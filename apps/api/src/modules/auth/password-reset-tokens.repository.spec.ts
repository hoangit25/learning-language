import { PrismaService } from '../../prisma/prisma.service';

import { PasswordResetTokensRepository } from './password-reset-tokens.repository';

interface PrismaMock {
  passwordResetToken: {
    updateMany: jest.Mock;
    create: jest.Mock;
    findFirst: jest.Mock;
  };
  user: { update: jest.Mock };
  refreshToken: { updateMany: jest.Mock };
  $transaction: jest.Mock;
}

interface TransactionMock {
  passwordResetToken: { updateMany: jest.Mock };
  user: { update: jest.Mock };
  refreshToken: { updateMany: jest.Mock };
}

const expiresAt = new Date('2026-12-17T10:15:00.000Z');
const tokenHash = 'c'.repeat(64);

describe('PasswordResetTokensRepository', () => {
  let prisma: PrismaMock;
  let transaction: TransactionMock;
  let repository: PasswordResetTokensRepository;

  beforeEach(() => {
    transaction = {
      passwordResetToken: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      user: { update: jest.fn().mockResolvedValue({}) },
      refreshToken: { updateMany: jest.fn().mockResolvedValue({ count: 2 }) },
    };

    prisma = {
      passwordResetToken: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        create: jest.fn().mockResolvedValue({ id: 't1' }),
        findFirst: jest.fn(),
      },
      user: { update: jest.fn() },
      refreshToken: { updateMany: jest.fn() },
      $transaction: jest.fn((callback: (client: TransactionMock) => unknown) =>
        callback(transaction)
      ),
    };

    repository = new PasswordResetTokensRepository(prisma as unknown as PrismaService);
  });

  it('invalidates every outstanding token of the user', async () => {
    const at = new Date('2026-12-17T10:00:00.000Z');

    await expect(repository.invalidateActiveForUser('u1', at)).resolves.toBe(1);

    expect(prisma.passwordResetToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'u1', usedAt: null },
      data: { usedAt: at },
    });
  });

  it('stores only the hash and expiry', async () => {
    await expect(repository.create({ userId: 'u1', tokenHash, expiresAt })).resolves.toEqual({
      id: 't1',
    });

    expect(prisma.passwordResetToken.create).toHaveBeenCalledWith({
      data: { userId: 'u1', tokenHash, expiresAt },
      select: { id: true },
    });
  });

  it('only returns tokens that are unused and not expired', async () => {
    prisma.passwordResetToken.findFirst.mockResolvedValue(null);
    const at = new Date('2026-12-17T10:00:00.000Z');

    await repository.findValidByHash(tokenHash, at);

    expect(prisma.passwordResetToken.findFirst).toHaveBeenCalledWith({
      where: { tokenHash, usedAt: null, expiresAt: { gt: at } },
      select: {
        id: true,
        userId: true,
        user: { select: { isActive: true, deletedAt: true } },
      },
    });
  });

  it('consumes the token, stores the hash and revokes sessions in one transaction', async () => {
    const at = new Date('2026-12-17T10:00:00.000Z');

    await expect(
      repository.resetPassword({ tokenId: 't1', userId: 'u1', passwordHash: 'new-hash', at })
    ).resolves.toBe(true);

    expect(transaction.passwordResetToken.updateMany).toHaveBeenCalledWith({
      where: { id: 't1', usedAt: null, expiresAt: { gt: at } },
      data: { usedAt: at },
    });
    expect(transaction.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { passwordHash: 'new-hash' },
    });
    expect(transaction.passwordResetToken.updateMany).toHaveBeenNthCalledWith(2, {
      where: { userId: 'u1', usedAt: null },
      data: { usedAt: at },
    });
    expect(transaction.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'u1', revokedAt: null },
      data: { revokedAt: at, revokedReason: 'PASSWORD_CHANGED' },
    });
  });

  it('reports false and changes nothing when the token was already consumed', async () => {
    transaction.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      repository.resetPassword({
        tokenId: 't1',
        userId: 'u1',
        passwordHash: 'new-hash',
        at: new Date(),
      })
    ).resolves.toBe(false);

    expect(transaction.user.update).not.toHaveBeenCalled();
    expect(transaction.refreshToken.updateMany).not.toHaveBeenCalled();
    expect(transaction.passwordResetToken.updateMany).toHaveBeenCalledTimes(1);
  });
});
