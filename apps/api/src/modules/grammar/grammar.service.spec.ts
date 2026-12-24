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
  let service: GrammarService;

  beforeEach(() => {
    isLanguageActive.mockReset().mockResolvedValue(true);
    isLevelOfLanguage.mockReset().mockResolvedValue(true);
    create.mockReset().mockResolvedValue(grammar);
    findById.mockReset().mockResolvedValue(grammar);
    update.mockReset().mockResolvedValue(grammar);

    service = new GrammarService({
      isLanguageActive,
      isLevelOfLanguage,
      create,
      findById,
      update,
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
});
