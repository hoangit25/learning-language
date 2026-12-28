import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { GrammarRepository } from './grammar.repository';
import { GrammarService } from './grammar.service';

const grammar = {
  id: 'grammar-1',
  languageId: 'language-1',
  levelId: null,
  title: 'Present simple',
  explanation: 'Used for habits',
  structure: 'S + V',
  examples: ['I work'],
  exceptions: null,
  displayOrder: 1,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const createInput = {
  languageId: 'language-1',
  title: 'Present simple',
  explanation: 'Used for habits',
};

describe('GrammarService', () => {
  const isLanguageActive = jest.fn();
  const isLevelOfLanguage = jest.fn();
  const create = jest.fn();
  const findById = jest.fn();
  const update = jest.fn();
  const findLessonGrammarContext = jest.fn();
  const findGrammarTarget = jest.fn();
  const findLastLinkDisplayOrder = jest.fn();
  const attachToLesson = jest.fn();
  const detachFromLesson = jest.fn();
  let service: GrammarService;

  beforeEach(() => {
    isLanguageActive.mockReset().mockResolvedValue(true);
    isLevelOfLanguage.mockReset().mockResolvedValue(true);
    create.mockReset().mockResolvedValue(grammar);
    findById.mockReset().mockResolvedValue(grammar);
    update.mockReset().mockResolvedValue(grammar);
    findLessonGrammarContext
      .mockReset()
      .mockResolvedValue({ id: 'lesson-1', courseStatus: 'DRAFT', languageId: 'language-1' });
    findGrammarTarget
      .mockReset()
      .mockResolvedValue({ id: 'grammar-1', languageId: 'language-1', isActive: true });
    findLastLinkDisplayOrder.mockReset().mockResolvedValue(1);
    attachToLesson.mockReset().mockResolvedValue({ id: 'link-1', displayOrder: 2 });
    detachFromLesson.mockReset().mockResolvedValue(true);

    service = new GrammarService({
      isLanguageActive,
      isLevelOfLanguage,
      create,
      findById,
      update,
      findLessonGrammarContext,
      findGrammarTarget,
      findLastLinkDisplayOrder,
      attachToLesson,
      detachFromLesson,
    } as unknown as GrammarRepository);
  });

  it('creates a grammar point with defaults', async () => {
    await service.create(createInput);

    expect(create).toHaveBeenCalledWith({
      languageId: 'language-1',
      levelId: null,
      title: 'Present simple',
      explanation: 'Used for habits',
      structure: null,
      examples: [],
      exceptions: null,
      displayOrder: 0,
    });
  });

  it('rejects inactive languages and levels from another language', async () => {
    isLanguageActive.mockResolvedValue(false);
    let error = await service.create(createInput).catch((thrown: unknown) => thrown);
    expect((error as AppException).details?.[0]?.field).toBe('languageId');

    isLanguageActive.mockResolvedValue(true);
    isLevelOfLanguage.mockResolvedValue(false);
    error = await service
      .create({ ...createInput, levelId: 'level-from-ja' })
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).details?.[0]?.field).toBe('levelId');
    expect(create).not.toHaveBeenCalled();
  });

  it('updates scalars and clears the level with null', async () => {
    await service.update('grammar-1', { title: 'Renamed', levelId: null });

    expect(update).toHaveBeenCalledWith('grammar-1', {
      title: 'Renamed',
      level: { disconnect: true },
    });
  });

  it('validates a new level against the existing language', async () => {
    findById.mockResolvedValue({ ...grammar, languageId: 'language-1' });
    isLevelOfLanguage.mockResolvedValue(false);

    const error = await service
      .update('grammar-1', { levelId: 'level-from-ja' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(isLevelOfLanguage).toHaveBeenCalledWith('level-from-ja', 'language-1');
    expect(update).not.toHaveBeenCalled();
  });

  it('rejects an unknown grammar point', async () => {
    findById.mockResolvedValue(null);

    const error = await service
      .update('grammar-1', { title: 'Renamed' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });

  it('appends an attachment after the last lesson entry', async () => {
    await service.attachToLesson('lesson-1', { grammarPointId: 'grammar-1' });

    expect(findLastLinkDisplayOrder).toHaveBeenCalledWith('lesson-1');
    expect(attachToLesson).toHaveBeenCalledWith('lesson-1', 'grammar-1', 2);
  });

  it('honours an explicit display order and skips the aggregate', async () => {
    await service.attachToLesson('lesson-1', { grammarPointId: 'grammar-1', displayOrder: 0 });

    expect(findLastLinkDisplayOrder).not.toHaveBeenCalled();
    expect(attachToLesson).toHaveBeenCalledWith('lesson-1', 'grammar-1', 0);
  });

  it('refuses attachments once the course leaves DRAFT', async () => {
    for (const status of ['IN_REVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED'] as const) {
      findLessonGrammarContext.mockResolvedValue({
        id: 'lesson-1',
        courseStatus: status,
        languageId: 'language-1',
      });

      const error = await service
        .attachToLesson('lesson-1', { grammarPointId: 'grammar-1' })
        .catch((thrown: unknown) => thrown);

      expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    }

    expect(attachToLesson).not.toHaveBeenCalled();
  });

  it('rejects unknown lessons and unknown grammar points', async () => {
    findLessonGrammarContext.mockResolvedValue(null);

    let error = await service
      .attachToLesson('missing', { grammarPointId: 'grammar-1' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    findLessonGrammarContext.mockResolvedValue({
      id: 'lesson-1',
      courseStatus: 'DRAFT',
      languageId: 'language-1',
    });
    findGrammarTarget.mockResolvedValue(null);

    error = await service
      .attachToLesson('lesson-1', { grammarPointId: 'missing' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    expect(attachToLesson).not.toHaveBeenCalled();
  });

  it('rejects inactive grammar and points from another language', async () => {
    findGrammarTarget.mockResolvedValue({
      id: 'grammar-1',
      languageId: 'language-1',
      isActive: false,
    });

    let error = await service
      .attachToLesson('lesson-1', { grammarPointId: 'grammar-1' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect((error as AppException).details?.[0]?.field).toBe('grammarPointId');
    expect((error as AppException).details?.[0]?.message).toContain('ngừng sử dụng');

    findGrammarTarget.mockResolvedValue({
      id: 'grammar-1',
      languageId: 'language-2',
      isActive: true,
    });

    error = await service
      .attachToLesson('lesson-1', { grammarPointId: 'grammar-1' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).details?.[0]?.message).toContain('ngôn ngữ');
    expect(attachToLesson).not.toHaveBeenCalled();
  });

  it('detaches an attachment and reports a missing link', async () => {
    await expect(service.detachFromLesson('lesson-1', 'grammar-1')).resolves.toEqual({
      removed: true,
    });

    expect(detachFromLesson).toHaveBeenCalledWith('lesson-1', 'grammar-1');

    detachFromLesson.mockResolvedValue(false);

    const error = await service
      .detachFromLesson('lesson-1', 'grammar-1')
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });

  it('keeps detaching behind the DRAFT freeze', async () => {
    findLessonGrammarContext.mockResolvedValue({
      id: 'lesson-1',
      courseStatus: 'PUBLISHED',
      languageId: 'language-1',
    });

    const error = await service
      .detachFromLesson('lesson-1', 'grammar-1')
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect(detachFromLesson).not.toHaveBeenCalled();
  });
});
