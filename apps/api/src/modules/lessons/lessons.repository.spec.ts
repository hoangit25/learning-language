import { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import { LessonsRepository } from './lessons.repository';

interface PrismaMock {
  courseModule: { findUnique: jest.Mock };
  lesson: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
  lessonVersion: { findUnique: jest.Mock };
}

const lesson = {
  id: 'lesson-1',
  moduleId: 'module-1',
  title: 'Lesson 1',
  slug: 'lesson-1',
  summary: null,
  contentBlocks: [],
  contentVersion: 1,
  estimatedMinutes: 10,
  displayOrder: 1,
  isPublished: false,
  version: 1,
};

const createData = {
  moduleId: 'module-1',
  title: 'Lesson 1',
  slug: 'lesson-1',
  summary: null,
  contentBlocks: [{ type: 'paragraph', text: 'Hello' }] as unknown as Prisma.InputJsonValue,
  estimatedMinutes: 10,
  displayOrder: 1,
};

describe('LessonsRepository', () => {
  let prisma: PrismaMock;
  let repository: LessonsRepository;

  beforeEach(() => {
    prisma = {
      courseModule: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'module-1',
          course: { id: 'course-1', status: 'DRAFT' },
        }),
      },
      lesson: {
        findUnique: jest.fn().mockResolvedValue({
          ...lesson,
          module: { course: { status: 'DRAFT' } },
        }),
        create: jest.fn().mockResolvedValue(lesson),
        update: jest.fn().mockResolvedValue(lesson),
      },
      lessonVersion: { findUnique: jest.fn().mockResolvedValue(null) },
    };
    repository = new LessonsRepository(prisma as unknown as PrismaService);
  });

  it('reads a module with its course status', async () => {
    await expect(repository.findModuleWithCourse('module-1')).resolves.toEqual({
      id: 'module-1',
      course: { id: 'course-1', status: 'DRAFT' },
    });
  });

  it('splits a lesson from its course status', async () => {
    const result = await repository.findLessonWithCourse('lesson-1');

    expect(result).toEqual({ lesson, courseStatus: 'DRAFT' });
  });

  it('creates and updates lessons with the public projection', async () => {
    await expect(repository.createLesson(createData)).resolves.toEqual(lesson);
    expect(prisma.lesson.create).toHaveBeenCalledWith({
      data: createData,
      select: expect.objectContaining({ id: true, contentBlocks: true, version: true }),
    });

    await expect(repository.updateLesson('lesson-1', { title: 'Renamed' })).resolves.toEqual(
      lesson
    );
    expect(prisma.lesson.update).toHaveBeenCalledWith({
      where: { id: 'lesson-1' },
      data: { title: 'Renamed' },
      select: expect.objectContaining({ id: true }),
    });
  });

  it('maps a duplicate slug to RESOURCE_CONFLICT', async () => {
    prisma.lesson.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Duplicate', {
        code: 'P2002',
        clientVersion: '5.22.0',
      })
    );

    const error = await repository.createLesson(createData).catch((thrown: unknown) => thrown);

    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });

  it('reads the learner lesson context with module and course', async () => {
    await repository.findPublishedLessonContext('lesson-1');

    const args = prisma.lesson.findUnique.mock.calls.at(-1)?.[0] as {
      where: Record<string, unknown>;
      select: Record<string, unknown>;
    };

    expect(args.where).toEqual({ id: 'lesson-1' });
    expect(args.select).toEqual(
      expect.objectContaining({
        contentBlocks: true,
        version: true,
        isPublished: true,
      })
    );
    expect(args.select).not.toHaveProperty('createdAt');
  });

  it('reads the snapshot of the requested lesson version', async () => {
    const snapshot = {
      version: 3,
      title: 'Lesson 1',
      summary: null,
      contentBlocks: [],
      estimatedMinutes: 10,
      publishedAt: new Date('2026-12-24T09:00:00.000Z'),
    };

    prisma.lessonVersion.findUnique.mockResolvedValue(snapshot);

    await expect(repository.findSnapshot('lesson-1', 3)).resolves.toEqual(snapshot);
    expect(prisma.lessonVersion.findUnique).toHaveBeenCalledWith({
      where: { lessonId_version: { lessonId: 'lesson-1', version: 3 } },
      select: expect.objectContaining({ contentBlocks: true, publishedAt: true }),
    });
  });
});
