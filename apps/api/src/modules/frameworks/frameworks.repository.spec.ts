import { PrismaService } from '../../prisma/prisma.service';

import { FrameworksRepository } from './frameworks.repository';

interface PrismaMock {
  language: { count: jest.Mock };
  learningFramework: {
    findMany: jest.Mock;
    count: jest.Mock;
    findFirst: jest.Mock;
  };
  $transaction: jest.Mock;
}

const framework = {
  id: '22222222-2222-4222-8222-222222222222',
  code: 'CEFR',
  name: 'Common European Framework of Reference',
  description: 'CEFR proficiency levels A1 to C2.',
  isActive: true,
};

describe('FrameworksRepository', () => {
  let prisma: PrismaMock;
  let repository: FrameworksRepository;

  beforeEach(() => {
    prisma = {
      language: { count: jest.fn().mockResolvedValue(1) },
      learningFramework: {
        findMany: jest.fn().mockResolvedValue([framework]),
        count: jest.fn().mockResolvedValue(1),
        findFirst: jest.fn().mockResolvedValue({ ...framework, versions: [] }),
      },
      $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
    };
    repository = new FrameworksRepository(prisma as unknown as PrismaService);
  });

  it('checks that the language is active', async () => {
    await expect(repository.isLanguageActive(framework.id)).resolves.toBe(true);
    expect(prisma.language.count).toHaveBeenCalledWith({
      where: { id: framework.id, isActive: true },
    });
  });

  it('lists active frameworks of an active language', async () => {
    const page = await repository.findActiveByLanguage(framework.id, 0, 20);

    expect(page).toEqual({ items: [framework], total: 1 });
    expect(prisma.learningFramework.findMany).toHaveBeenCalledWith({
      where: { languageId: framework.id, isActive: true, language: { isActive: true } },
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        isActive: true,
      },
      orderBy: [{ code: 'asc' }],
      skip: 0,
      take: 20,
    });
    expect(prisma.learningFramework.count).toHaveBeenCalledWith({
      where: { languageId: framework.id, isActive: true, language: { isActive: true } },
    });
  });

  it('reads a framework with only active versions and levels', async () => {
    await repository.findWithLevels(framework.id);

    const args = prisma.learningFramework.findFirst.mock.calls[0][0] as {
      where: Record<string, unknown>;
      select: {
        versions: {
          where: Record<string, unknown>;
          select: { levels: { where: Record<string, unknown> } };
        };
      };
    };

    expect(args.where).toEqual({
      id: framework.id,
      isActive: true,
      language: { isActive: true },
    });
    expect(args.select.versions.where).toEqual({ isActive: true });
    expect(args.select.versions.select.levels.where).toEqual({ isActive: true });
  });

  it('returns null for unknown frameworks', async () => {
    prisma.learningFramework.findFirst.mockResolvedValue(null);

    await expect(repository.findWithLevels(framework.id)).resolves.toBeNull();
  });
});
