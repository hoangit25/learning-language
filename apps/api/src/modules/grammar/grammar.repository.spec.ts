import { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import { GrammarRepository } from './grammar.repository';

interface PrismaMock {
  language: { count: jest.Mock };
  proficiencyLevel: { findFirst: jest.Mock };
  lesson: { findUnique: jest.Mock };
  lessonGrammar: {
    aggregate: jest.Mock;
    create: jest.Mock;
    deleteMany: jest.Mock;
    findMany: jest.Mock;
  };
  grammarPoint: { create: jest.Mock; findUnique: jest.Mock; update: jest.Mock };
}

const grammar = {
  id: 'grammar-1',
  languageId: 'language-1',
  title: 'Present simple',
  levelId: null,
};

const link = {
  id: 'link-1',
  lessonId: 'lesson-1',
  grammarPointId: 'grammar-1',
  displayOrder: 4,
  createdAt: new Date(),
  grammarPoint: {
    id: 'grammar-1',
    title: 'Present simple',
    explanation: 'Used for habits',
    structure: 'S + V',
    examples: ['I work'],
    exceptions: null,
  },
};

const createData = {
  languageId: 'language-1',
  levelId: null,
  title: 'Present simple',
  explanation: 'Used for habits',
  structure: 'S + V',
  examples: ['I work'],
  exceptions: null,
  displayOrder: 1,
};

describe('GrammarRepository', () => {
  let prisma: PrismaMock;
  let repository: GrammarRepository;

  beforeEach(() => {
    prisma = {
      language: { count: jest.fn().mockResolvedValue(1) },
      proficiencyLevel: { findFirst: jest.fn().mockResolvedValue({ id: 'level-1' }) },
      lesson: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'lesson-1',
          module: { course: { status: 'DRAFT', languageId: 'language-1' } },
        }),
      },
      lessonGrammar: {
        aggregate: jest.fn().mockResolvedValue({ _max: { displayOrder: 3 } }),
        create: jest.fn().mockResolvedValue(link),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        findMany: jest.fn().mockResolvedValue([]),
      },
      grammarPoint: {
        create: jest.fn().mockResolvedValue(grammar),
        findUnique: jest.fn().mockResolvedValue(grammar),
        update: jest.fn().mockResolvedValue(grammar),
      },
    };
    repository = new GrammarRepository(prisma as unknown as PrismaService);
  });

  it('checks language and level membership', async () => {
    await expect(repository.isLanguageActive('language-1')).resolves.toBe(true);
    await expect(repository.isLevelOfLanguage('level-1', 'language-1')).resolves.toBe(true);

    expect(prisma.proficiencyLevel.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'level-1',
        isActive: true,
        frameworkVersion: { framework: { languageId: 'language-1', isActive: true } },
      },
      select: { id: true },
    });
  });

  it('creates and updates grammar points with the public projection', async () => {
    await expect(repository.create(createData)).resolves.toEqual(grammar);
    expect(prisma.grammarPoint.create).toHaveBeenCalledWith({
      data: createData,
      select: expect.objectContaining({ id: true, title: true, displayOrder: true }),
    });

    await expect(repository.update('grammar-1', { title: 'Renamed' })).resolves.toEqual(grammar);
    expect(prisma.grammarPoint.update).toHaveBeenCalledWith({
      where: { id: 'grammar-1' },
      data: { title: 'Renamed' },
      select: expect.objectContaining({ id: true }),
    });
  });

  it('maps a duplicate title to RESOURCE_CONFLICT', async () => {
    prisma.grammarPoint.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Duplicate', {
        code: 'P2002',
        clientVersion: '5.22.0',
      })
    );

    const error = await repository.create(createData).catch((thrown: unknown) => thrown);

    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });

  it('finds a grammar point by id', async () => {
    await expect(repository.findById('grammar-1')).resolves.toEqual(grammar);
  });

  it('resolves the lesson context used by the attach rules', async () => {
    await expect(repository.findLessonGrammarContext('lesson-1')).resolves.toEqual({
      id: 'lesson-1',
      courseStatus: 'DRAFT',
      languageId: 'language-1',
    });

    prisma.lesson.findUnique.mockResolvedValue(null);

    await expect(repository.findLessonGrammarContext('missing')).resolves.toBeNull();
  });

  it('reads the grammar target fields needed by the attach rules', async () => {
    await expect(repository.findGrammarTarget('grammar-1')).resolves.toEqual(grammar);

    expect(prisma.grammarPoint.findUnique).toHaveBeenCalledWith({
      where: { id: 'grammar-1' },
      select: { id: true, languageId: true, isActive: true },
    });
  });

  it('appends a link after the last display order, or starts at zero', async () => {
    await expect(repository.findLastLinkDisplayOrder('lesson-1')).resolves.toBe(3);

    prisma.lessonGrammar.aggregate.mockResolvedValue({ _max: { displayOrder: null } });

    await expect(repository.findLastLinkDisplayOrder('lesson-1')).resolves.toBe(-1);
  });

  it('creates the link and maps a duplicate to a conflict', async () => {
    await expect(repository.attachToLesson('lesson-1', 'grammar-1', 4)).resolves.toEqual(link);

    expect(prisma.lessonGrammar.create).toHaveBeenCalledWith({
      data: { lessonId: 'lesson-1', grammarPointId: 'grammar-1', displayOrder: 4 },
      select: expect.objectContaining({ lessonId: true, grammarPointId: true }),
    });

    prisma.lessonGrammar.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Duplicate', {
        code: 'P2002',
        clientVersion: '5.22.0',
        meta: { target: ['lesson_id', 'grammar_point_id'] },
      })
    );

    const error = await repository
      .attachToLesson('lesson-1', 'grammar-1', 4)
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });

  it('reports whether the link existed when detaching', async () => {
    await expect(repository.detachFromLesson('lesson-1', 'grammar-1')).resolves.toBe(true);

    prisma.lessonGrammar.deleteMany.mockResolvedValue({ count: 0 });

    await expect(repository.detachFromLesson('lesson-1', 'grammar-1')).resolves.toBe(false);
  });

  it('reads the learner list with active filters and lesson ordering', async () => {
    prisma.lessonGrammar.findMany.mockResolvedValue([{ displayOrder: 0, grammarPoint: grammar }]);

    await expect(repository.findActiveGrammarForLesson('lesson-1')).resolves.toEqual([
      { displayOrder: 0, grammarPoint: grammar },
    ]);

    expect(prisma.lessonGrammar.findMany).toHaveBeenCalledWith({
      where: { lessonId: 'lesson-1', grammarPoint: { isActive: true } },
      select: expect.objectContaining({ displayOrder: true, grammarPoint: expect.any(Object) }),
      orderBy: [{ displayOrder: 'asc' }, { grammarPoint: { title: 'asc' } }],
    });
  });
});
