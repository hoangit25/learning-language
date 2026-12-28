import { Injectable } from '@nestjs/common';
import { Prisma, type CourseStatus } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import {
  LESSON_VOCABULARY_ITEM_SELECT,
  LESSON_VOCABULARY_LINK_SELECT,
  VOCABULARY_SELECT,
  type LessonVocabularyItemRecord,
  type LessonVocabularyLinkRecord,
  type VocabularyRecord,
} from './vocabulary.types';

export interface TranslationInput {
  languageCode: string;
  translation: string;
  notes: string | null;
}

/** Lesson context needed before a vocabulary link may be written (P4-05). */
export interface LessonVocabularyContext {
  id: string;
  courseStatus: CourseStatus;
  languageId: string;
}

/** Vocabulary fields the attach rules depend on. */
export interface VocabularyTarget {
  id: string;
  languageId: string;
  isActive: boolean;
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

  /** Lesson, its course status and the course language, used to validate a vocabulary link. */
  async findLessonVocabularyContext(lessonId: string): Promise<LessonVocabularyContext | null> {
    const row = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: {
        id: true,
        module: { select: { course: { select: { status: true, languageId: true } } } },
      },
    });

    if (!row) {
      return null;
    }

    return {
      id: row.id,
      courseStatus: row.module.course.status,
      languageId: row.module.course.languageId,
    };
  }

  async findVocabularyTarget(vocabularyId: string): Promise<VocabularyTarget | null> {
    return this.prisma.vocabulary.findUnique({
      where: { id: vocabularyId },
      select: { id: true, languageId: true, isActive: true },
    });
  }

  /** Highest display order already used by the lesson, or -1 when the lesson has no links. */
  async findLastDisplayOrder(lessonId: string): Promise<number> {
    const aggregate = await this.prisma.lessonVocabulary.aggregate({
      where: { lessonId },
      _max: { displayOrder: true },
    });

    return aggregate._max.displayOrder ?? -1;
  }

  async attachToLesson(
    lessonId: string,
    vocabularyId: string,
    displayOrder: number
  ): Promise<LessonVocabularyLinkRecord> {
    try {
      return await this.prisma.lessonVocabulary.create({
        data: { lessonId, vocabularyId, displayOrder },
        select: LESSON_VOCABULARY_LINK_SELECT,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ERROR_CODES.RESOURCE_CONFLICT,
          'Từ vựng đã được gắn vào bài học này'
        );
      }

      throw error;
    }
  }

  /** Removes the link; `false` means the lesson never carried that vocabulary entry. */
  async detachFromLesson(lessonId: string, vocabularyId: string): Promise<boolean> {
    const result = await this.prisma.lessonVocabulary.deleteMany({
      where: { lessonId, vocabularyId },
    });

    return result.count > 0;
  }

  /** Learner study list: active vocabulary only, ordered by the lesson then the term (P4-05). */
  async findActiveForLesson(lessonId: string): Promise<LessonVocabularyItemRecord[]> {
    return this.prisma.lessonVocabulary.findMany({
      where: { lessonId, vocabulary: { isActive: true } },
      select: LESSON_VOCABULARY_ITEM_SELECT,
      orderBy: [{ displayOrder: 'asc' }, { vocabulary: { term: 'asc' } }],
    });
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
