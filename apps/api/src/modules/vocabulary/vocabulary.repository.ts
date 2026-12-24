import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import { VOCABULARY_SELECT, type VocabularyRecord } from './vocabulary.types';

export interface TranslationInput {
  languageCode: string;
  translation: string;
  notes: string | null;
}

export interface CreateVocabularyData {
  languageId: string;
  term: string;
  reading: string | null;
  partOfSpeech: string | null;
  definition: string;
  examples: string[];
  difficulty: number;
  tags: string[];
  translations: TranslationInput[];
}

@Injectable()
export class VocabularyRepository {
  constructor(private readonly prisma: PrismaService) {}

  async isLanguageActive(languageId: string): Promise<boolean> {
    const count = await this.prisma.language.count({
      where: { id: languageId, isActive: true },
    });

    return count > 0;
  }

  async create(data: CreateVocabularyData): Promise<VocabularyRecord> {
    try {
      return await this.prisma.vocabulary.create({
        data: {
          languageId: data.languageId,
          term: data.term,
          reading: data.reading,
          partOfSpeech: data.partOfSpeech,
          definition: data.definition,
          examples: data.examples,
          difficulty: data.difficulty,
          tags: data.tags,
          translations: { create: data.translations },
        },
        select: VOCABULARY_SELECT,
      });
    } catch (error) {
      this.rethrowDuplicate(error);
      throw error;
    }
  }

  async findById(id: string): Promise<VocabularyRecord | null> {
    return this.prisma.vocabulary.findUnique({
      where: { id },
      select: VOCABULARY_SELECT,
    });
  }

  async updateWithTranslations(
    id: string,
    data: Prisma.VocabularyUpdateInput,
    translations?: TranslationInput[]
  ): Promise<VocabularyRecord> {
    try {
      return await this.prisma.$transaction(async (transaction) => {
        await transaction.vocabulary.update({ where: { id }, data });

        if (translations !== undefined) {
          await transaction.vocabularyTranslation.deleteMany({
            where: { vocabularyId: id },
          });

          if (translations.length > 0) {
            await transaction.vocabularyTranslation.createMany({
              data: translations.map((translation) => ({
                vocabularyId: id,
                ...translation,
              })),
            });
          }
        }

        return transaction.vocabulary.findUniqueOrThrow({
          where: { id },
          select: VOCABULARY_SELECT,
        });
      });
    } catch (error) {
      this.rethrowDuplicate(error);
      throw error;
    }
  }

  private rethrowDuplicate(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target) ? (error.meta?.target as string[]) : [];

      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        target.includes('language_code')
          ? 'Bản dịch cho ngôn ngữ này đã tồn tại'
          : 'Từ vựng đã tồn tại cho ngôn ngữ này'
      );
    }
  }
}
