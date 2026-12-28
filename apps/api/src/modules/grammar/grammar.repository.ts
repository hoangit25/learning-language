import { Injectable } from '@nestjs/common';
import { Prisma, type CourseStatus } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import {
  GRAMMAR_SELECT,
  LESSON_GRAMMAR_ITEM_SELECT,
  LESSON_GRAMMAR_LINK_SELECT,
  type GrammarRecord,
  type LessonGrammarItemRecord,
  type LessonGrammarLinkRecord,
} from './grammar.types';

export interface CreateGrammarData {
  languageId: string;
  levelId: string | null;
  title: string;
  explanation: string;
  structure: string | null;
  examples: string[];
  exceptions: string | null;
  displayOrder: number;
}

/** Lesson context needed before a grammar link may be written (P4-06). */
export interface LessonGrammarContext {
  id: string;
  courseStatus: CourseStatus;
  languageId: string;
}

/** Grammar fields the attach rules depend on. */
export interface GrammarTarget {
  id: string;
  languageId: string;
  isActive: boolean;
}

@Injectable()
export class GrammarRepository {
  constructor(private readonly prisma: PrismaService) {}

  async isLanguageActive(languageId: string): Promise<boolean> {
    const count = await this.prisma.language.count({
      where: { id: languageId, isActive: true },
    });

    return count > 0;
  }

  async isLevelOfLanguage(levelId: string, languageId: string): Promise<boolean> {
    const row = await this.prisma.proficiencyLevel.findFirst({
      where: {
        id: levelId,
        isActive: true,
        frameworkVersion: { framework: { languageId, isActive: true } },
      },
      select: { id: true },
    });

    return row !== null;
  }

  async create(data: CreateGrammarData): Promise<GrammarRecord> {
    try {
      return await this.prisma.grammarPoint.create({ data, select: GRAMMAR_SELECT });
    } catch (error) {
      this.rethrowDuplicate(error);
      throw error;
    }
  }

  async findById(id: string): Promise<GrammarRecord | null> {
    return this.prisma.grammarPoint.findUnique({
      where: { id },
      select: GRAMMAR_SELECT,
    });
  }

  async update(id: string, data: Prisma.GrammarPointUpdateInput): Promise<GrammarRecord> {
    try {
      return await this.prisma.grammarPoint.update({
        where: { id },
        data,
        select: GRAMMAR_SELECT,
      });
    } catch (error) {
      this.rethrowDuplicate(error);
      throw error;
    }
  }

  /** Lesson, its course status and the course language, used to validate a grammar link. */
  async findLessonGrammarContext(lessonId: string): Promise<LessonGrammarContext | null> {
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

  async findGrammarTarget(grammarPointId: string): Promise<GrammarTarget | null> {
    return this.prisma.grammarPoint.findUnique({
      where: { id: grammarPointId },
      select: { id: true, languageId: true, isActive: true },
    });
  }

  /** Highest display order already used by the lesson, or -1 when the lesson has no links. */
  async findLastLinkDisplayOrder(lessonId: string): Promise<number> {
    const aggregate = await this.prisma.lessonGrammar.aggregate({
      where: { lessonId },
      _max: { displayOrder: true },
    });

    return aggregate._max.displayOrder ?? -1;
  }

  async attachToLesson(
    lessonId: string,
    grammarPointId: string,
    displayOrder: number
  ): Promise<LessonGrammarLinkRecord> {
    try {
      return await this.prisma.lessonGrammar.create({
        data: { lessonId, grammarPointId, displayOrder },
        select: LESSON_GRAMMAR_LINK_SELECT,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ERROR_CODES.RESOURCE_CONFLICT,
          'Điểm ngữ pháp đã được gắn vào bài học này'
        );
      }

      throw error;
    }
  }

  /** Removes the link; `false` means the lesson never carried that grammar point. */
  async detachFromLesson(lessonId: string, grammarPointId: string): Promise<boolean> {
    const result = await this.prisma.lessonGrammar.deleteMany({
      where: { lessonId, grammarPointId },
    });

    return result.count > 0;
  }

  /** Learner study list: active grammar only, ordered by the lesson then the title (P4-06). */
  async findActiveGrammarForLesson(lessonId: string): Promise<LessonGrammarItemRecord[]> {
    return this.prisma.lessonGrammar.findMany({
      where: { lessonId, grammarPoint: { isActive: true } },
      select: LESSON_GRAMMAR_ITEM_SELECT,
      orderBy: [{ displayOrder: 'asc' }, { grammarPoint: { title: 'asc' } }],
    });
  }

  private rethrowDuplicate(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Tiêu đề ngữ pháp đã tồn tại cho ngôn ngữ này'
      );
    }
  }
}
