import { PrismaService } from '../../prisma/prisma.service';

import { CategoriesRepository } from './categories.repository';

interface PrismaMock {
  language: { count: jest.Mock };
  courseCategory: { findMany: jest.Mock };
}

const category = {
  id: '55555555-5555-4555-8555-555555555555',
  parentId: null,
  name: 'General English',
  slug: 'general-english',
  description: null,
  displayOrder: 1,
  isActive: true,
};

describe('CategoriesRepository', () => {
  let prisma: PrismaMock;
  let repository: CategoriesRepository;

  beforeEach(() => {
    prisma = {
      language: { count: jest.fn().mockResolvedValue(1) },
      courseCategory: { findMany: jest.fn().mockResolvedValue([category]) },
    };
    repository = new CategoriesRepository(prisma as unknown as PrismaService);
  });

  it('checks that the language is active', async () => {
    await expect(repository.isLanguageActive(category.id)).resolves.toBe(true);
    expect(prisma.language.count).toHaveBeenCalledWith({
      where: { id: category.id, isActive: true },
    });
  });

  it('lists active categories of an active language in display order', async () => {
    await expect(repository.findActiveByLanguage(category.id)).resolves.toEqual([category]);

    expect(prisma.courseCategory.findMany).toHaveBeenCalledWith({
      where: { languageId: category.id, isActive: true, language: { isActive: true } },
      select: {
        id: true,
        parentId: true,
        name: true,
        slug: true,
        description: true,
        displayOrder: true,
        isActive: true,
      },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    });
  });
});
