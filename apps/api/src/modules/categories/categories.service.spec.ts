import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import type { CategoriesRepository } from './categories.repository';
import { buildCategoryTree, CategoriesService } from './categories.service';
import type { CategoryRecord } from './category.types';

function row(id: string, overrides: Partial<CategoryRecord> = {}): CategoryRecord {
  return {
    id,
    parentId: null,
    name: id,
    slug: id,
    description: null,
    displayOrder: 1,
    isActive: true,
    ...overrides,
  };
}

describe('buildCategoryTree', () => {
  it('nests children under their parent and orders both levels', () => {
    const tree = buildCategoryTree([
      row('exam', { name: 'Exam', displayOrder: 3 }),
      row('general', { name: 'General', displayOrder: 1 }),
      row('toefl', { parentId: 'exam', name: 'TOEFL', displayOrder: 2 }),
      row('ielts', { parentId: 'exam', name: 'IELTS', displayOrder: 1 }),
    ]);

    expect(tree.map((node) => node.id)).toEqual(['general', 'exam']);
    expect(tree[1].children.map((node) => node.id)).toEqual(['ielts', 'toefl']);
  });

  it('treats an orphaned child as a root instead of dropping it', () => {
    const tree = buildCategoryTree([row('child', { parentId: 'missing-parent', name: 'Child' })]);

    expect(tree.map((node) => node.id)).toEqual(['child']);
  });

  it('keeps the tree stable for an empty catalogue', () => {
    expect(buildCategoryTree([])).toEqual([]);
  });
});

describe('CategoriesService', () => {
  const isLanguageActive = jest.fn();
  const findActiveByLanguage = jest.fn();
  let service: CategoriesService;

  beforeEach(() => {
    isLanguageActive.mockReset().mockResolvedValue(true);
    findActiveByLanguage
      .mockReset()
      .mockResolvedValue([
        row('general', { name: 'General', displayOrder: 1 }),
        row('exam', { name: 'Exam', displayOrder: 2 }),
        row('ielts', { parentId: 'exam', name: 'IELTS', displayOrder: 1 }),
      ]);

    service = new CategoriesService({
      isLanguageActive,
      findActiveByLanguage,
    } as unknown as CategoriesRepository);
  });

  it('returns the category tree of an active language', async () => {
    const tree = await service.tree('language-id');

    expect(tree.map((node) => node.id)).toEqual(['general', 'exam']);
    expect(tree[1].children.map((node) => node.id)).toEqual(['ielts']);
  });

  it('rejects an unknown or inactive language', async () => {
    isLanguageActive.mockResolvedValue(false);

    const error = await service.tree('language-id').catch((thrown: unknown) => thrown);

    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    expect(findActiveByLanguage).not.toHaveBeenCalled();
  });
});
