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
  const findLessonVocabularyContext = jest.fn();
  const findVocabularyTarget = jest.fn();
  const findLastDisplayOrder = jest.fn();
  const attachToLesson = jest.fn();
  const detachFromLesson = jest.fn();
  let service: VocabularyService;

  beforeEach(() => {
    isLanguageActive.mockReset().mockResolvedValue(true);
    create.mockReset().mockResolvedValue(entry);
    findById.mockReset().mockResolvedValue(entry);
    updateWithTranslations.mockReset().mockResolvedValue(entry);
    findLessonVocabularyContext
      .mockReset()
      .mockResolvedValue({ id: 'lesson-1', courseStatus: 'DRAFT', languageId: 'language-1' });
    findVocabularyTarget
      .mockReset()
      .mockResolvedValue({ id: 'vocabulary-1', languageId: 'language-1', isActive: true });
    findLastDisplayOrder.mockReset().mockResolvedValue(2);
    attachToLesson.mockReset().mockResolvedValue({ id: 'link-1', displayOrder: 3 });
    detachFromLesson.mockReset().mockResolvedValue(true);

    service = new VocabularyService({
      isLanguageActive,
      create,
      findById,
      updateWithTranslations,
      findLessonVocabularyContext,
      findVocabularyTarget,
      findLastDisplayOrder,
      attachToLesson,
      detachFromLesson,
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

  it('appends an attachment after the last lesson entry', async () => {
    await service.attachToLesson('lesson-1', { vocabularyId: 'vocabulary-1' });

    expect(findLastDisplayOrder).toHaveBeenCalledWith('lesson-1');
    expect(attachToLesson).toHaveBeenCalledWith('lesson-1', 'vocabulary-1', 3);
  });

  it('honours an explicit display order and skips the aggregate', async () => {
    await service.attachToLesson('lesson-1', { vocabularyId: 'vocabulary-1', displayOrder: 0 });

    expect(findLastDisplayOrder).not.toHaveBeenCalled();
    expect(attachToLesson).toHaveBeenCalledWith('lesson-1', 'vocabulary-1', 0);
  });

  it('refuses attachments once the course leaves DRAFT', async () => {
    for (const status of ['IN_REVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED'] as const) {
      findLessonVocabularyContext.mockResolvedValue({
        id: 'lesson-1',
        courseStatus: status,
        languageId: 'language-1',
      });

      const error = await service
        .attachToLesson('lesson-1', { vocabularyId: 'vocabulary-1' })
        .catch((thrown: unknown) => thrown);

      expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    }

    expect(attachToLesson).not.toHaveBeenCalled();
  });

  it('rejects unknown lessons and unknown vocabulary entries', async () => {
    findLessonVocabularyContext.mockResolvedValue(null);

    let error = await service
      .attachToLesson('missing', { vocabularyId: 'vocabulary-1' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    findLessonVocabularyContext.mockResolvedValue({
      id: 'lesson-1',
      courseStatus: 'DRAFT',
      languageId: 'language-1',
    });
    findVocabularyTarget.mockResolvedValue(null);

    error = await service
      .attachToLesson('lesson-1', { vocabularyId: 'missing' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    expect(attachToLesson).not.toHaveBeenCalled();
  });

  it('rejects inactive vocabulary and entries from another language', async () => {
    findVocabularyTarget.mockResolvedValue({
      id: 'vocabulary-1',
      languageId: 'language-1',
      isActive: false,
    });

    let error = await service
      .attachToLesson('lesson-1', { vocabularyId: 'vocabulary-1' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect((error as AppException).details?.[0]?.field).toBe('vocabularyId');
    expect((error as AppException).details?.[0]?.message).toContain('ngừng sử dụng');

    findVocabularyTarget.mockResolvedValue({
      id: 'vocabulary-1',
      languageId: 'language-2',
      isActive: true,
    });

    error = await service
      .attachToLesson('lesson-1', { vocabularyId: 'vocabulary-1' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).details?.[0]?.message).toContain('ngôn ngữ');
    expect(attachToLesson).not.toHaveBeenCalled();
  });

  it('detaches an attachment and reports a missing link', async () => {
    await expect(service.detachFromLesson('lesson-1', 'vocabulary-1')).resolves.toEqual({
      removed: true,
    });

    expect(detachFromLesson).toHaveBeenCalledWith('lesson-1', 'vocabulary-1');

    detachFromLesson.mockResolvedValue(false);

    const error = await service
      .detachFromLesson('lesson-1', 'vocabulary-1')
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });

  it('keeps detaching behind the DRAFT freeze', async () => {
    findLessonVocabularyContext.mockResolvedValue({
      id: 'lesson-1',
      courseStatus: 'PUBLISHED',
      languageId: 'language-1',
    });

    const error = await service
      .detachFromLesson('lesson-1', 'vocabulary-1')
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect(detachFromLesson).not.toHaveBeenCalled();
  });
});
