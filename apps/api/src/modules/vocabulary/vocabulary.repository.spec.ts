import { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import { VocabularyRepository } from './vocabulary.repository';

interface PrismaMock {
  language: { count: jest.Mock };
  vocabulary: { create: jest.Mock; findUnique: jest.Mock };
  vocabularyTranslation: { deleteMany: jest.Mock; createMany: jest.Mock };
  $transaction: jest.Mock;
}

interface TransactionMock {
  vocabulary: { update: jest.Mock; findUniqueOrThrow: jest.Mock };
  vocabularyTranslation: { deleteMany: jest.Mock; createMany: jest.Mock };
}

const entry = {
  id: 'vocabulary-1',
  languageId: 'language-1',
  term: 'hello',
  translations: [],
};

const createData = {
  languageId: 'language-1',
  term: 'hello',
  reading: null,
  partOfSpeech: null,
  definition: 'A greeting',
  examples: [],
  difficulty: 1,
  tags: [],
  translations: [{ languageCode: 'vi', translation: 'xin chào', notes: null }],
};

describe('VocabularyRepository', () => {
  let prisma: PrismaMock;
  let transaction: TransactionMock;
  let repository: VocabularyRepository;

  beforeEach(() => {
    transaction = {
      vocabulary: {
        update: jest.fn().mockResolvedValue({}),
        findUniqueOrThrow: jest.fn().mockResolvedValue(entry),
      },
      vocabularyTranslation: {
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
        createMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };

    prisma = {
      language: { count: jest.fn().mockResolvedValue(1) },
      vocabulary: {
        create: jest.fn().mockResolvedValue(entry),
        findUnique: jest.fn().mockResolvedValue(entry),
      },
      vocabularyTranslation: {
        deleteMany: jest.fn(),
        createMany: jest.fn(),
      },
      $transaction: jest.fn((callback: (client: TransactionMock) => unknown) =>
        callback(transaction)
      ),
    };

    repository = new VocabularyRepository(prisma as unknown as PrismaService);
  });

  it('checks that the language is active', async () => {
    await expect(repository.isLanguageActive('language-1')).resolves.toBe(true);
  });

  it('creates the entry with nested translations', async () => {
    await expect(repository.create(createData)).resolves.toEqual(entry);

    expect(prisma.vocabulary.create).toHaveBeenCalledWith({
      data: {
        languageId: 'language-1',
        term: 'hello',
        reading: null,
        partOfSpeech: null,
        definition: 'A greeting',
        examples: [],
        difficulty: 1,
        tags: [],
        translations: { create: createData.translations },
      },
      select: expect.objectContaining({ id: true, translations: expect.any(Object) }),
    });
  });

  it('maps duplicate terms and duplicate translation languages', async () => {
    prisma.vocabulary.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Duplicate', {
        code: 'P2002',
        clientVersion: '5.22.0',
        meta: { target: ['language_id', 'term'] },
      })
    );

    let error = await repository.create(createData).catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect((error as AppException).message).toContain('Từ vựng');

    prisma.vocabulary.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Duplicate', {
        code: 'P2002',
        clientVersion: '5.22.0',
        meta: { target: ['vocabulary_id', 'language_code'] },
      })
    );

    error = await repository.create(createData).catch((thrown: unknown) => thrown);
    expect((error as AppException).message).toContain('Bản dịch');
  });

  it('replaces translations in one transaction', async () => {
    await expect(
      repository.updateWithTranslations('vocabulary-1', { definition: 'Updated' }, [
        { languageCode: 'en', translation: 'hello', notes: null },
      ])
    ).resolves.toEqual(entry);

    expect(transaction.vocabulary.update).toHaveBeenCalledWith({
      where: { id: 'vocabulary-1' },
      data: { definition: 'Updated' },
    });
    expect(transaction.vocabularyTranslation.deleteMany).toHaveBeenCalledWith({
      where: { vocabularyId: 'vocabulary-1' },
    });
    expect(transaction.vocabularyTranslation.createMany).toHaveBeenCalledWith({
      data: [
        { vocabularyId: 'vocabulary-1', languageCode: 'en', translation: 'hello', notes: null },
      ],
    });
  });

  it('keeps translations when the update does not include them', async () => {
    await repository.updateWithTranslations('vocabulary-1', { difficulty: 3 });

    expect(transaction.vocabularyTranslation.deleteMany).not.toHaveBeenCalled();
    expect(transaction.vocabularyTranslation.createMany).not.toHaveBeenCalled();
  });

  it('finds an entry by id', async () => {
    await expect(repository.findById('vocabulary-1')).resolves.toEqual(entry);
  });
});
