import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import { AuthorizationRepository } from './authorization.repository';

interface PrismaMock {
  userRole: {
    findMany: jest.Mock;
    createMany: jest.Mock;
    deleteMany: jest.Mock;
  };
  role: {
    findUnique: jest.Mock;
  };
}

describe('AuthorizationRepository', () => {
  let prisma: PrismaMock;
  let repository: AuthorizationRepository;

  beforeEach(() => {
    prisma = {
      userRole: {
        findMany: jest.fn().mockResolvedValue([]),
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      role: { findUnique: jest.fn().mockResolvedValue({ id: 'r1' }) },
    };
    repository = new AuthorizationRepository(prisma as unknown as PrismaService);
  });

  it('flattens and de-duplicates roles and permission keys of an active account', async () => {
    prisma.userRole.findMany.mockResolvedValue([
      {
        role: {
          name: 'STUDENT',
          permissions: [
            { permission: { key: 'ai.use' } },
            { permission: { key: 'user.read.self' } },
          ],
        },
      },
      {
        role: {
          name: 'CONTENT_REVIEWER',
          permissions: [
            { permission: { key: 'content.review' } },
            { permission: { key: 'ai.use' } },
          ],
        },
      },
      { role: { name: 'STUDENT', permissions: [{ permission: { key: 'ai.use' } }] } },
    ]);

    await expect(repository.findAccess('u1')).resolves.toEqual({
      roles: ['CONTENT_REVIEWER', 'STUDENT'],
      permissions: ['ai.use', 'content.review', 'user.read.self'],
    });

    expect(prisma.userRole.findMany).toHaveBeenCalledWith({
      where: { userId: 'u1', user: { isActive: true, deletedAt: null } },
      select: {
        role: {
          select: {
            name: true,
            permissions: { select: { permission: { select: { key: true } } } },
          },
        },
      },
    });
  });

  it('assigns a known role idempotently', async () => {
    await expect(repository.assignRole('u1', 'STUDENT')).resolves.toBe(true);

    expect(prisma.role.findUnique).toHaveBeenCalledWith({
      where: { name: 'STUDENT' },
      select: { id: true },
    });
    expect(prisma.userRole.createMany).toHaveBeenCalledWith({
      data: [{ userId: 'u1', roleId: 'r1' }],
      skipDuplicates: true,
    });
  });

  it('reports false when the role was already assigned', async () => {
    prisma.userRole.createMany.mockResolvedValue({ count: 0 });

    await expect(repository.assignRole('u1', 'STUDENT')).resolves.toBe(false);
  });

  it('refuses to assign an unknown role', async () => {
    prisma.role.findUnique.mockResolvedValue(null);

    const error = await repository.assignRole('u1', 'GHOST').catch((thrown: unknown) => thrown);

    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    expect(prisma.userRole.createMany).not.toHaveBeenCalled();
  });

  it('removes an assigned role and reports unknown roles as false', async () => {
    await expect(repository.removeRole('u1', 'STUDENT')).resolves.toBe(true);
    expect(prisma.userRole.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'u1', roleId: 'r1' },
    });

    prisma.role.findUnique.mockResolvedValue(null);
    await expect(repository.removeRole('u1', 'GHOST')).resolves.toBe(false);
  });
});
