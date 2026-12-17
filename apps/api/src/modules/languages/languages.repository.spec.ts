import { PrismaService } from '../../prisma/prisma.service';

import { LanguagesRepository } from './languages.repository';

interface PrismaMock {
  language: {
    findMany: jest.Mock;
    findFirst: jest.Mock;
    count: jest.Mock;
  };
  $transaction: jest.Mock;
}

const language = {
  id: '11111111-1111-4111-8111-111111111111',
  code: 'en',
  name: 'English',
  nativeName: 'English',
  displayOrder: 1,
  isActive: true,
};

describe('LanguagesRepository', () => {
  let prisma: PrismaMock;
  let repository: LanguagesRepository;

  beforeEach(() => {
    prisma = {
      language: {
        findMany: jest.fn().mockResolvedValue([language]),
        findFirst: jest.fn().mockResolvedValue(language),
        count: jest.fn().mockResolvedValue(1),
      },
      $transaction: jest.fn((operations: Promise<unknown>[]) => Promise.all(operations)),
    };
    repository = new LanguagesRepository(prisma as unknown as PrismaService);
  });

  it('lists only active languages in display order with pagination', async () => {
    const page = await repository.findActivePage(2, 2);

    expect(page).toEqual({ items: [language], total: 1 });
    expect(prisma.language.findMany).toHaveBeenCalledWith({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        nativeName: true,
        displayOrder: true,
        isActive: true,
      },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
      skip: 2,
      take: 2,
    });
    expect(prisma.language.count).toHaveBeenCalledWith({ where: { isActive: true } });
  });

  it('finds one active language by id', async () => {
    await expect(repository.findActiveById(language.id)).resolves.toEqual(language);

    expect(prisma.language.findFirst).toHaveBeenCalledWith({
      where: { id: language.id, isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        nativeName: true,
        displayOrder: true,
        isActive: true,
      },
    });
  });

  it('returns null for unknown or inactive ids', async () => {
    prisma.language.findFirst.mockResolvedValue(null);

    await expect(repository.findActiveById(language.id)).resolves.toBeNull();
  });
});
