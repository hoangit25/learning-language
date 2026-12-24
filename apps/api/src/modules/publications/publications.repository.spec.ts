import { PrismaService } from '../../prisma/prisma.service';

import { PublicationsRepository } from './publications.repository';

interface TransactionMock {
  course: { updateMany: jest.Mock; findUniqueOrThrow: jest.Mock };
  lessonVersion: { createMany: jest.Mock };
  courseModule: { updateMany: jest.Mock };
  lesson: { updateMany: jest.Mock };
  exercise: { updateMany: jest.Mock };
  publicationHistory: { create: jest.Mock };
}

interface PrismaMock {
  course: { findUnique: jest.Mock };
  lesson: { findUnique: jest.Mock };
  publicationHistory: { findMany: jest.Mock; count: jest.Mock };
  lessonVersion: { findMany: jest.Mock; count: jest.Mock };
  $transaction: jest.Mock;
}

const course = { id: 'course-1', status: 'PUBLISHED', version: 1 };
const lesson = {
  id: 'lesson-1',
  version: 1,
  title: 'Lesson',
  summary: null,
  contentBlocks: [{ type: 'paragraph', text: 'Hello' }],
  estimatedMinutes: 10,
};

describe('PublicationsRepository', () => {
  let prisma: PrismaMock;
  let transaction: TransactionMock;
  let repository: PublicationsRepository;

  beforeEach(() => {
    transaction = {
      course: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: jest.fn().mockResolvedValue(course),
      },
      lessonVersion: { createMany: jest.fn().mockResolvedValue({ count: 1 }) },
      courseModule: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      lesson: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      exercise: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      publicationHistory: { create: jest.fn().mockResolvedValue({ id: 'publication-1' }) },
    };

    prisma = {
      course: { findUnique: jest.fn() },
      lesson: { findUnique: jest.fn() },
      publicationHistory: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      lessonVersion: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      $transaction: jest.fn((argument: unknown) =>
        typeof argument === 'function'
          ? (argument as (client: TransactionMock) => unknown)(transaction)
          : Promise.all(argument as Promise<unknown>[])
      ),
    };

    repository = new PublicationsRepository(prisma as unknown as PrismaService);
  });

  it('reads the course tree needed for publishing', async () => {
    const tree = {
      id: 'course-1',
      status: 'APPROVED',
      version: 1,
      publishedAt: null,
      modules: [{ lessons: [lesson] }],
    };
    prisma.course.findUnique.mockResolvedValue(tree);

    await expect(repository.findCourseForPublish('course-1')).resolves.toEqual(tree);
  });

  it('publishes in one transaction and snapshots every lesson', async () => {
    const at = new Date('2026-12-23T10:00:00.000Z');

    await expect(repository.publish('course-1', 'admin-1', 1, [lesson], at)).resolves.toEqual(
      course
    );

    expect(transaction.course.updateMany).toHaveBeenCalledWith({
      where: { id: 'course-1', status: 'APPROVED' },
      data: { status: 'PUBLISHED', publishedAt: at, version: 1 },
    });
    expect(transaction.lessonVersion.createMany).toHaveBeenCalledWith({
      data: [
        {
          lessonId: 'lesson-1',
          version: 1,
          title: 'Lesson',
          summary: null,
          contentBlocks: lesson.contentBlocks,
          estimatedMinutes: 10,
          publishedAt: at,
        },
      ],
      skipDuplicates: true,
    });
    expect(transaction.courseModule.updateMany).toHaveBeenCalledWith({
      where: { courseId: 'course-1' },
      data: { isPublished: true },
    });
    expect(transaction.lesson.updateMany).toHaveBeenCalledWith({
      where: { module: { courseId: 'course-1' } },
      data: { isPublished: true },
    });
    expect(transaction.exercise.updateMany).toHaveBeenCalledWith({
      where: { lesson: { module: { courseId: 'course-1' } } },
      data: { isPublished: true },
    });
    expect(transaction.publicationHistory.create).toHaveBeenCalledWith({
      data: { courseId: 'course-1', publishedById: 'admin-1', version: 1, publishedAt: at },
    });
  });

  it('does nothing when the course is no longer APPROVED', async () => {
    transaction.course.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      repository.publish('course-1', 'admin-1', 1, [lesson], new Date())
    ).resolves.toBeNull();
    expect(transaction.lessonVersion.createMany).not.toHaveBeenCalled();
    expect(transaction.publicationHistory.create).not.toHaveBeenCalled();
  });

  it('exposes existence checks and paginated reads', async () => {
    prisma.course.findUnique.mockResolvedValue({ id: 'course-1' });
    prisma.lesson.findUnique.mockResolvedValue(null);

    await expect(repository.courseExists('course-1')).resolves.toBe(true);
    await expect(repository.lessonExists('lesson-1')).resolves.toBe(false);
    await expect(repository.listPublications('course-1', 0, 20)).resolves.toEqual({
      items: [],
      total: 0,
    });
    await expect(repository.listLessonVersions('lesson-1', 0, 20)).resolves.toEqual({
      items: [],
      total: 0,
    });
  });
});
