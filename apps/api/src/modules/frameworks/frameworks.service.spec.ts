import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { FrameworksRepository } from './frameworks.repository';
import { FrameworksService } from './frameworks.service';

const framework = {
  id: '22222222-2222-4222-8222-222222222222',
  code: 'CEFR',
  name: 'Common European Framework of Reference',
  description: 'CEFR proficiency levels A1 to C2.',
  isActive: true,
};

const frameworkWithLevels = {
  ...framework,
  versions: [
    {
      id: '33333333-3333-4333-8333-333333333333',
      version: '2020',
      name: 'CEFR Companion Volume (2020)',
      levels: [
        {
          id: '44444444-4444-4444-8444-444444444444',
          code: 'A1',
          name: 'A1',
          description: null,
          displayOrder: 1,
          minScore: null,
          maxScore: null,
          isActive: true,
        },
      ],
    },
  ],
};

describe('FrameworksService', () => {
  const isLanguageActive = jest.fn();
  const findActiveByLanguage = jest.fn();
  const findWithLevels = jest.fn();
  let service: FrameworksService;

  beforeEach(() => {
    isLanguageActive.mockReset().mockResolvedValue(true);
    findActiveByLanguage.mockReset().mockResolvedValue({ items: [framework], total: 1 });
    findWithLevels.mockReset().mockResolvedValue(frameworkWithLevels);

    service = new FrameworksService({
      isLanguageActive,
      findActiveByLanguage,
      findWithLevels,
    } as unknown as FrameworksRepository);
  });

  it('returns a paginated framework list for an active language', async () => {
    const result = await service.listByLanguage(framework.id, {});

    expect(findActiveByLanguage).toHaveBeenCalledWith(framework.id, 0, 20);
    expect(result).toEqual({
      items: [framework],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
  });

  it('rejects an unknown or inactive language', async () => {
    isLanguageActive.mockResolvedValue(false);

    const error = await service.listByLanguage(framework.id, {}).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    expect(findActiveByLanguage).not.toHaveBeenCalled();
  });

  it('returns a framework with versions and levels', async () => {
    await expect(service.getWithLevels(framework.id)).resolves.toEqual(frameworkWithLevels);
  });

  it('rejects an unknown framework', async () => {
    findWithLevels.mockResolvedValue(null);

    const error = await service.getWithLevels(framework.id).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });
});
