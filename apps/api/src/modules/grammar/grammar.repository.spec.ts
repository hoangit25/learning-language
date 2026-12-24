import { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import { GrammarRepository } from './grammar.repository';

interface PrismaMock {
  language: { count: jest.Mock };
  proficiencyLevel: { findFirst: jest.Mock };
  grammarPoint: { create: jest.Mock; findUnique: jest.Mock; update: jest.Mock };
}

const grammar = {
  id: 'grammar-1',
  languageId: 'language-1',
  title: 'Present simple',
  levelId: null,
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
});
