import { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import { CoursesRepository } from './courses.repository';

interface PrismaMock {
  language: { count: jest.Mock };
  courseCategory: { findFirst: jest.Mock };
  proficiencyLevel: { findFirst: jest.Mock };
  course: {
    create: jest.Mock;
    findUnique: jest.Mock;
    findFirst: jest.Mock;
    update: jest.Mock;
    findMany: jest.Mock;
    count: jest.Mock;
  };
  $transaction: jest.Mock;
}

const course = {
  id: '66666666-6666-4666-8666-666666666666',
  status: 'DRAFT',
};

const catalogueCard = {
  id: '77777777-7777-4777-8777-777777777777',
  title: 'Published course',
  slug: 'published-course',
  shortDescription: null,
  thumbnailUrl: null,
  isFree: true,
  priceVnd: 0,
  estimatedHours: null,
  publishedAt: new Date('2026-12-20T09:00:00.000Z'),
  version: 1,
  language: { id: '11111111-1111-4111-8111-111111111111', code: 'en', name: 'English' },
  category: null,
  level: null,
};

const createData = {
  languageId: '11111111-1111-4111-8111-111111111111',
  categoryId: null,
  levelId: null,
  authorId: 'user-1',
  title: 'E2E course',
  slug: 'e2e-course',
  description: 'Description',
  shortDescription: null,
  thumbnailUrl: null,
  isFree: false,
  priceVnd: 199000,
  estimatedHours: null,
  learningObjectives: ['Objective'],
  prerequisites: [],
};

describe('CoursesRepository', () => {
  let prisma: PrismaMock;
  let repository: CoursesRepository;

  beforeEach(() => {
    prisma = {
      language: { count: jest.fn().mockResolvedValue(1) },
      courseCategory: { findFirst: jest.fn().mockResolvedValue({ id: 'category' }) },
      proficiencyLevel: { findFirst: jest.fn().mockResolvedValue({ id: 'level' }) },
      course: {
        create: jest.fn().mockResolvedValue(course),
        findUnique: jest.fn().mockResolvedValue(course),
        findFirst: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockResolvedValue(course),
        findMany: jest.fn().mockResolvedValue([catalogueCard]),
        count: jest.fn().mockResolvedValue(1),
      },
      $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
    };
    repository = new CoursesRepository(prisma as unknown as PrismaService);
  });

  it('checks language, category and level membership', async () => {
    await expect(repository.isLanguageActive(createData.languageId)).resolves.toBe(true);
    await expect(repository.isCategoryOfLanguage('category', createData.languageId)).resolves.toBe(
      true
    );
    await expect(repository.isLevelOfLanguage('level', createData.languageId)).resolves.toBe(true);

    expect(prisma.language.count).toHaveBeenCalledWith({
      where: { id: createData.languageId, isActive: true },
    });
    expect(prisma.courseCategory.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'category',
        languageId: createData.languageId,
        isActive: true,
      },
      select: { id: true },
    });
    expect(prisma.proficiencyLevel.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'level',
        isActive: true,
        frameworkVersion: {
          framework: { languageId: createData.languageId, isActive: true },
        },
      },
      select: { id: true },
    });
  });

  it('creates a course with the public projection', async () => {
    await expect(repository.create(createData)).resolves.toEqual(course);

    expect(prisma.course.create).toHaveBeenCalledWith({
      data: createData,
      select: expect.objectContaining({ id: true, status: true, priceVnd: true }),
    });
  });

  it('maps a duplicate slug to RESOURCE_CONFLICT on create and update', async () => {
    const duplicate = new Prisma.PrismaClientKnownRequestError('Duplicate slug', {
      code: 'P2002',
      clientVersion: '5.22.0',
    });

    prisma.course.create.mockRejectedValue(duplicate);
    await expect(repository.create(createData)).rejects.toBeInstanceOf(AppException);

    prisma.course.update.mockRejectedValue(duplicate);
    const error = await repository
      .update(course.id, { title: 'Changed' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });

  it('rethrows unexpected database errors', async () => {
    prisma.course.create.mockRejectedValue(new Error('connection reset'));

    await expect(repository.create(createData)).rejects.toThrow('connection reset');
  });

  it('finds a course by id', async () => {
    await expect(repository.findById(course.id)).resolves.toEqual(course);
  });

  it('exposes only published courses and applies every supplied catalogue filter', async () => {
    const page = await repository.findPublishedPage(
      {
        languageId: createData.languageId,
        levelId: '88888888-8888-4888-8888-888888888888',
        categoryId: '99999999-9999-4999-8999-999999999999',
        isFree: true,
        search: 'english',
      },
      20,
      20
    );

    const where = {
      status: 'PUBLISHED',
      languageId: createData.languageId,
      levelId: '88888888-8888-4888-8888-888888888888',
      categoryId: '99999999-9999-4999-8999-999999999999',
      isFree: true,
      title: { contains: 'english', mode: 'insensitive' },
    };

    expect(page).toEqual({ items: [catalogueCard], total: 1 });
    expect(prisma.course.findMany).toHaveBeenCalledWith({
      where,
      select: expect.objectContaining({ id: true, title: true, priceVnd: true, publishedAt: true }),
      orderBy: [{ publishedAt: { sort: 'desc', nulls: 'last' } }, { title: 'asc' }],
      skip: 20,
      take: 20,
    });
    expect(prisma.course.count).toHaveBeenCalledWith({ where });
  });

  it('keeps unpublished statuses out and drops empty filters', async () => {
    await repository.findPublishedPage({}, 0, 20);

    expect(prisma.course.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: 'PUBLISHED' }, skip: 0, take: 20 })
    );
  });

  it('keeps an explicit isFree=false filter', async () => {
    await repository.findPublishedPage({ isFree: false }, 0, 20);

    expect(prisma.course.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: 'PUBLISHED', isFree: false } })
    );
  });

  it('reads the published detail with a status filter and outline projection', async () => {
    const detail = { ...catalogueCard, modules: [] };

    prisma.course.findFirst.mockResolvedValue(detail);

    await expect(repository.findPublishedDetail(course.id)).resolves.toEqual(detail);

    const args = prisma.course.findFirst.mock.calls[0][0] as {
      where: Record<string, unknown>;
      select: Record<string, unknown>;
    };

    expect(args.where).toEqual({ id: course.id, status: 'PUBLISHED' });
    expect(args.select).toEqual(
      expect.objectContaining({
        description: true,
        learningObjectives: true,
        prerequisites: true,
      })
    );
    expect(args.select).not.toHaveProperty('authorId');
    expect(args.select).not.toHaveProperty('status');

    const modules = args.select.modules as {
      where: Record<string, unknown>;
      orderBy: unknown;
      select: Record<string, unknown>;
    };

    expect(modules.where).toEqual({ isPublished: true });
    expect(modules.orderBy).toEqual([{ displayOrder: 'asc' }, { title: 'asc' }]);

    const lessons = modules.select.lessons as {
      where: Record<string, unknown>;
      select: Record<string, unknown>;
    };

    expect(lessons.where).toEqual({ isPublished: true });
    expect(lessons.select).not.toHaveProperty('contentBlocks');
  });

  it('returns null when the course is not published', async () => {
    await expect(repository.findPublishedDetail(course.id)).resolves.toBeNull();
    expect(prisma.course.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: course.id, status: 'PUBLISHED' } })
    );
  });
});
