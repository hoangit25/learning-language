import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { LanguagesRepository } from './languages.repository';
import { LanguagesService } from './languages.service';

const language = {
  id: '11111111-1111-4111-8111-111111111111',
  code: 'en',
  name: 'English',
  nativeName: 'English',
  displayOrder: 1,
  isActive: true,
};

describe('LanguagesService', () => {
  const findActivePage = jest.fn();
  const findActiveById = jest.fn();
  let service: LanguagesService;

  beforeEach(() => {
    findActivePage.mockReset().mockResolvedValue({ items: [language], total: 5 });
    findActiveById.mockReset().mockResolvedValue(language);

    service = new LanguagesService({
      findActivePage,
      findActiveById,
    } as unknown as LanguagesRepository);
  });

  it('returns a paginated catalogue using the approved defaults', async () => {
    const result = await service.list({});

    expect(findActivePage).toHaveBeenCalledWith(0, 20);
    expect(result).toEqual({
      items: [language],
      pagination: { page: 1, pageSize: 20, total: 5, totalPages: 1 },
    });
  });

  it('applies explicit pagination values', async () => {
    await service.list({ page: 3, pageSize: 2 });

    expect(findActivePage).toHaveBeenCalledWith(4, 2);
  });

  it('returns one language or a not-found error', async () => {
    await expect(service.getById(language.id)).resolves.toEqual(language);

    findActiveById.mockResolvedValue(null);

    const error = await service.getById(language.id).catch((thrown: unknown) => thrown);

    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });
});
