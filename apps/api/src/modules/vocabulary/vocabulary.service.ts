import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES, type FieldError } from '../../common/http/error-codes';

import type {
  CreateVocabularyDto,
  UpdateVocabularyDto,
  VocabularyTranslationDto,
} from './dto/vocabulary.dto';
import { VocabularyRepository, type TranslationInput } from './vocabulary.repository';
import type { VocabularyRecord } from './vocabulary.types';

@Injectable()
export class VocabularyService {
  constructor(private readonly vocabulary: VocabularyRepository) {}

  async create(input: CreateVocabularyDto): Promise<VocabularyRecord> {
    if (!(await this.vocabulary.isLanguageActive(input.languageId))) {
      throw new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu từ vựng không hợp lệ', [
        { field: 'languageId', message: 'Ngôn ngữ không tồn tại hoặc đã ngừng hoạt động' },
      ]);
    }

    const translations = this.translations(input.translations ?? []);

    return this.vocabulary.create({
      languageId: input.languageId,
      term: input.term,
      reading: input.reading ?? null,
      partOfSpeech: input.partOfSpeech ?? null,
      definition: input.definition,
      examples: input.examples ?? [],
      difficulty: input.difficulty ?? 1,
      tags: input.tags ?? [],
      translations,
    });
  }

  async update(id: string, input: UpdateVocabularyDto): Promise<VocabularyRecord> {
    const existing = await this.vocabulary.findById(id);

    if (!existing) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Từ vựng không tồn tại');
    }

    const data: Prisma.VocabularyUpdateInput = {};
    const copyable = [
      'term',
      'reading',
      'partOfSpeech',
      'definition',
      'examples',
      'difficulty',
      'tags',
    ] as const;

    for (const key of copyable) {
      if (input[key] !== undefined) {
        (data as Record<string, unknown>)[key] = input[key];
      }
    }

    const translations =
      input.translations !== undefined ? this.translations(input.translations) : undefined;

    return this.vocabulary.updateWithTranslations(id, data, translations);
  }

  private translations(input: VocabularyTranslationDto[]): TranslationInput[] {
    const errors: FieldError[] = [];
    const seen = new Set<string>();

    input.forEach((translation, index) => {
      if (seen.has(translation.languageCode)) {
        errors.push({
          field: `translations[${index}].languageCode`,
          message: 'Mỗi ngôn ngữ chỉ được có một bản dịch',
        });
      }

      seen.add(translation.languageCode);
    });

    if (errors.length > 0) {
      throw new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu từ vựng không hợp lệ', errors);
    }

    return input.map((translation) => ({
      languageCode: translation.languageCode,
      translation: translation.translation,
      notes: translation.notes ?? null,
    }));
  }
}
