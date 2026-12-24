import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { VocabularyRepository } from './vocabulary.repository';
import { VocabularyService } from './vocabulary.service';

const entry = {
  id: 'vocabulary-1',
  languageId: 'language-1',
  term: 'hello',
  reading: null,
  partOfSpeech: null,
  definition: 'A greeting',
  examples: [],
  difficulty: 1,
  tags: [],
  isActive: true,
  translations: [],
  createdAt: new Date(),
  updatedAt: new Date(),
};

const createInput = {
  languageId: 'language-1',
  term: 'hello',
  definition: 'A greeting',
};

describe('VocabularyService', () => {
  const isLanguageActive = jest.fn();
  const create = jest.fn();
  const findById = jest.fn();
  const updateWithTranslations = jest.fn();
  let service: VocabularyService;

  beforeEach(() => {
    isLanguageActive.mockReset().mockResolvedValue(true);
    create.mockReset().mockResolvedValue(entry);
    findById.mockReset().mockResolvedValue(entry);
    updateWithTranslations.mockReset().mockResolvedValue(entry);

    service = new VocabularyService({
      isLanguageActive,
      create,
      findById,
      updateWithTranslations,
    } as unknown as VocabularyRepository);
  });

  it('creates an entry with defaults and normalised translations', async () => {
    await service.create({
      ...createInput,
      translations: [{ languageCode: 'vi', translation: 'xin chào' }],
    });

    expect(create).toHaveBeenCalledWith({
      languageId: 'language-1',
      term: 'hello',
      reading: null,
      partOfSpeech: null,
      definition: 'A greeting',
      examples: [],
      difficulty: 1,
      tags: [],
      translations: [{ languageCode: 'vi', translation: 'xin chào', notes: null }],
    });
  });

  it('rejects an inactive language', async () => {
    isLanguageActive.mockResolvedValue(false);

    const error = await service.create(createInput).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect((error as AppException).details?.[0]?.field).toBe('languageId');
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects duplicate translation languages with a field path', async () => {
    const error = await service
      .create({
        ...createInput,
        translations: [
          { languageCode: 'vi', translation: 'xin chào' },
          { languageCode: 'vi', translation: 'chào' },
        ],
      })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect((error as AppException).details?.[0]?.field).toBe('translations[1].languageCode');
    expect(create).not.toHaveBeenCalled();
  });

  it('updates scalars without touching translations when omitted', async () => {
    await service.update('vocabulary-1', { difficulty: 4 });

    expect(updateWithTranslations).toHaveBeenCalledWith(
      'vocabulary-1',
      { difficulty: 4 },
      undefined
    );
  });

  it('replaces translations when they are provided', async () => {
    await service.update('vocabulary-1', {
      translations: [{ languageCode: 'en', translation: 'hello' }],
    });

    expect(updateWithTranslations).toHaveBeenCalledWith('vocabulary-1', {}, [
      { languageCode: 'en', translation: 'hello', notes: null },
    ]);
  });

  it('rejects an unknown entry', async () => {
    findById.mockResolvedValue(null);

    const error = await service
      .update('vocabulary-1', { difficulty: 2 })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    expect(updateWithTranslations).not.toHaveBeenCalled();
  });
});
