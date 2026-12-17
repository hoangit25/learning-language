import { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import { UsersRepository } from './users.repository';

interface PrismaMock {
  user: {
    findFirst: jest.Mock;
    create: jest.Mock;
    count: jest.Mock;
    updateMany: jest.Mock;
  };
}

function createPrismaMock(): PrismaMock {
  return {
    user: {
      findFirst: jest.fn(),
      create: jest.fn(),
      count: jest.fn(),
      updateMany: jest.fn(),
    },
  };
}

const createInput = {
  email: ' New@Example.com ',
  passwordHash: 'argon2id-hash',
  displayName: '  Lan  ',
};

describe('UsersRepository', () => {
  let prisma: PrismaMock;
  let repository: UsersRepository;

  beforeEach(() => {
    prisma = createPrismaMock();
    repository = new UsersRepository(prisma as unknown as PrismaService);
  });

  it('reads a public user without leaking password_hash and ignores soft-deleted rows', async () => {
    prisma.user.findFirst.mockResolvedValue({ id: 'u1', email: 'lan@example.com' });

    const result = await repository.findPublicById('u1');
    const args = prisma.user.findFirst.mock.calls[0][0] as {
      where: Record<string, unknown>;
      select: Record<string, unknown>;
    };

    expect(result).toEqual({ id: 'u1', email: 'lan@example.com' });
    expect(args.where).toEqual({ id: 'u1', deletedAt: null });
    expect(args.select.passwordHash).toBeUndefined();
    expect(args.select.email).toBe(true);
  });

  it('normalises the email and returns credentials for authentication', async () => {
    prisma.user.findFirst.mockResolvedValue(null);

    await repository.findCredentialsByEmail('  Student@Example.COM ');

    expect(prisma.user.findFirst).toHaveBeenCalledWith({
      where: { email: 'student@example.com', deletedAt: null },
      select: { id: true, email: true, passwordHash: true, isActive: true },
    });
  });

  it('counts soft-deleted accounts too, because the unique index covers them', async () => {
    prisma.user.count.mockResolvedValue(1);

    await expect(repository.emailExists(' A@B.CO ')).resolves.toBe(true);

    expect(prisma.user.count).toHaveBeenCalledWith({ where: { email: 'a@b.co' } });
  });

  it('creates with a normalised email, a trimmed display name and a public projection', async () => {
    prisma.user.create.mockResolvedValue({ id: 'u1' });

    await repository.create(createInput);

    const args = prisma.user.create.mock.calls[0][0] as {
      data: Record<string, unknown>;
      select: Record<string, unknown>;
    };

    expect(args.data).toEqual({
      email: 'new@example.com',
      passwordHash: 'argon2id-hash',
      displayName: 'Lan',
    });
    expect(args.select.passwordHash).toBeUndefined();
    expect(args.select.id).toBe(true);
  });

  it('connects the requested roles atomically on create', async () => {
    prisma.user.create.mockResolvedValue({ id: 'u1' });

    await repository.create({ ...createInput, roleNames: ['STUDENT'] });

    const args = prisma.user.create.mock.calls[0][0] as { data: Record<string, unknown> };

    expect(args.data.roles).toEqual({ create: [{ role: { connect: { name: 'STUDENT' } } }] });
  });

  it('maps a duplicate email to RESOURCE_CONFLICT', async () => {
    prisma.user.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed on the fields: (`email`)',
        {
          code: 'P2002',
          clientVersion: '5.22.0',
        }
      )
    );

    const error = await repository.create(createInput).catch((thrown: unknown) => thrown);

    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect((error as AppException).status).toBe(409);
  });

  it('rethrows unexpected database errors instead of hiding them', async () => {
    prisma.user.create.mockRejectedValue(new Error('connection refused'));

    await expect(repository.create(createInput)).rejects.toThrow('connection refused');
  });

  it('guards every mutation against soft-deleted rows', async () => {
    prisma.user.updateMany.mockResolvedValue({ count: 1 });
    const at = new Date('2026-12-17T10:00:00.000Z');

    await expect(repository.markLogin('u1', at)).resolves.toBe(true);
    expect(prisma.user.updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: 'u1', deletedAt: null },
      data: { lastLoginAt: at },
    });

    await expect(repository.updatePasswordHash('u1', 'new-hash')).resolves.toBe(true);
    expect(prisma.user.updateMany).toHaveBeenNthCalledWith(2, {
      where: { id: 'u1', deletedAt: null },
      data: { passwordHash: 'new-hash' },
    });

    await expect(repository.softDelete('u1', at)).resolves.toBe(true);
    expect(prisma.user.updateMany).toHaveBeenNthCalledWith(3, {
      where: { id: 'u1', deletedAt: null },
      data: { deletedAt: at, isActive: false },
    });
  });

  it('updates the display name for active accounts only', async () => {
    prisma.user.updateMany.mockResolvedValue({ count: 1 });

    await expect(repository.updateDisplayName('u1', '  Lan mới  ')).resolves.toBe(true);

    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: 'u1', deletedAt: null },
      data: { displayName: 'Lan mới' },
    });
  });

  it('reports false when the account no longer changes', async () => {
    prisma.user.updateMany.mockResolvedValue({ count: 0 });

    await expect(repository.softDelete('missing')).resolves.toBe(false);
  });
});
