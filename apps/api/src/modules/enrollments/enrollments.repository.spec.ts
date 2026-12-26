import { Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';

import { EnrollmentsRepository } from './enrollments.repository';

interface PrismaMock {
  course: { findUnique: jest.Mock };
  enrollment: {
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    findMany: jest.Mock;
    count: jest.Mock;
  };
  $transaction: jest.Mock;
}

const userId = '11111111-1111-4111-8111-111111111111';
const courseId = '66666666-6666-4666-8666-666666666666';

const enrollment = {
  id: '99999999-9999-4999-8999-999999999999',
  status: 'ACTIVE',
  enrolledAt: new Date('2026-12-25T09:00:00.000Z'),
  lastAccessedAt: null,
  completedAt: null,
  course: {
    id: courseId,
    title: 'English essentials',
    slug: 'english-essentials',
    thumbnailUrl: null,
    isFree: true,
    priceVnd: 0,
    estimatedHours: 12,
    language: { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', code: 'en', name: 'English' },
    level: null,
  },
};

describe('EnrollmentsRepository', () => {
  let prisma: PrismaMock;
  let repository: EnrollmentsRepository;

  beforeEach(() => {
    prisma = {
      course: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: courseId, status: 'PUBLISHED', isFree: true }),
      },
      enrollment: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue(enrollment),
        update: jest.fn().mockResolvedValue(enrollment),
        findMany: jest.fn().mockResolvedValue([enrollment]),
        count: jest.fn().mockResolvedValue(1),
      },
      $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
    };

    repository = new EnrollmentsRepository(prisma as unknown as PrismaService);
  });

  it('reads the minimal course target used to decide enrollment', async () => {
    await expect(repository.findCourseTarget(courseId)).resolves.toEqual({
      id: courseId,
      status: 'PUBLISHED',
      isFree: true,
    });

    expect(prisma.course.findUnique).toHaveBeenCalledWith({
      where: { id: courseId },
      select: { id: true, status: true, isFree: true },
    });
  });

  it('looks a learner enrollment up by the compound key', async () => {
    await expect(repository.findForUser(userId, courseId)).resolves.toBeNull();

    expect(prisma.enrollment.findUnique).toHaveBeenCalledWith({
      where: { userId_courseId: { userId, courseId } },
      select: expect.objectContaining({ id: true, status: true, enrolledAt: true }),
    });
  });

  it('creates the enrollment with the learner projection', async () => {
    await expect(repository.create(userId, courseId)).resolves.toEqual({
      enrollment,
      created: true,
    });

    expect(prisma.enrollment.create).toHaveBeenCalledWith({
      data: { userId, courseId },
      select: expect.objectContaining({ course: expect.any(Object) }),
    });
  });

  it('resolves a concurrent duplicate to the stored row instead of failing', async () => {
    const duplicate = new Prisma.PrismaClientKnownRequestError('Duplicate enrollment', {
      code: 'P2002',
      clientVersion: '5.22.0',
    });

    prisma.enrollment.create.mockRejectedValue(duplicate);
    prisma.enrollment.findUnique.mockResolvedValue(enrollment);

    await expect(repository.create(userId, courseId)).resolves.toEqual({
      enrollment,
      created: false,
    });
    expect(prisma.enrollment.findUnique).toHaveBeenCalledWith({
      where: { userId_courseId: { userId, courseId } },
      select: expect.any(Object),
    });
  });

  it('rethrows a duplicate it cannot resolve and unexpected errors', async () => {
    const duplicate = new Prisma.PrismaClientKnownRequestError('Duplicate enrollment', {
      code: 'P2002',
      clientVersion: '5.22.0',
    });

    prisma.enrollment.create.mockRejectedValue(duplicate);
    await expect(repository.create(userId, courseId)).rejects.toBe(duplicate);

    prisma.enrollment.create.mockRejectedValue(new Error('connection reset'));
    await expect(repository.create(userId, courseId)).rejects.toThrow('connection reset');
  });

  it('lists a learner enrollments newest first', async () => {
    const page = await repository.listForUser(userId, 20, 10);

    expect(page).toEqual({ items: [enrollment], total: 1 });
    expect(prisma.enrollment.findMany).toHaveBeenCalledWith({
      where: { userId },
      select: expect.objectContaining({ id: true, course: expect.any(Object) }),
      orderBy: [{ enrolledAt: 'desc' }, { id: 'asc' }],
      skip: 20,
      take: 10,
    });
    expect(prisma.enrollment.count).toHaveBeenCalledWith({ where: { userId } });
  });

  it('stamps the last access time of an enrollment', async () => {
    const accessedAt = new Date('2026-12-25T10:00:00.000Z');

    await repository.markAccessed(enrollment.id, accessedAt);

    expect(prisma.enrollment.update).toHaveBeenCalledWith({
      where: { id: enrollment.id },
      data: { lastAccessedAt: accessedAt },
    });
  });
});
