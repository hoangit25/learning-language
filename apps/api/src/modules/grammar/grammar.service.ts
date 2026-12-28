import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES, type FieldError } from '../../common/http/error-codes';

import type { CreateGrammarDto, UpdateGrammarDto } from './dto/grammar.dto';
import type { AttachLessonGrammarDto } from './dto/lesson-grammar.dto';
import { GrammarRepository } from './grammar.repository';
import type { GrammarRecord, LessonGrammarLinkRecord } from './grammar.types';

@Injectable()
export class GrammarService {
  constructor(private readonly grammar: GrammarRepository) {}

  async create(input: CreateGrammarDto): Promise<GrammarRecord> {
    if (!(await this.grammar.isLanguageActive(input.languageId))) {
      throw new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu ngữ pháp không hợp lệ', [
        { field: 'languageId', message: 'Ngôn ngữ không tồn tại hoặc đã ngừng hoạt động' },
      ]);
    }

    if (input.levelId && !(await this.grammar.isLevelOfLanguage(input.levelId, input.languageId))) {
      throw new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu ngữ pháp không hợp lệ', [
        { field: 'levelId', message: 'Cấp độ không thuộc ngôn ngữ của điểm ngữ pháp' },
      ]);
    }

    return this.grammar.create({
      languageId: input.languageId,
      levelId: input.levelId ?? null,
      title: input.title,
      explanation: input.explanation,
      structure: input.structure ?? null,
      examples: input.examples ?? [],
      exceptions: input.exceptions ?? null,
      displayOrder: input.displayOrder ?? 0,
    });
  }

  async update(id: string, input: UpdateGrammarDto): Promise<GrammarRecord> {
    const existing = await this.grammar.findById(id);

    if (!existing) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Điểm ngữ pháp không tồn tại');
    }

    if (
      input.levelId &&
      !(await this.grammar.isLevelOfLanguage(input.levelId, existing.languageId))
    ) {
      throw new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu ngữ pháp không hợp lệ', [
        { field: 'levelId', message: 'Cấp độ không thuộc ngôn ngữ của điểm ngữ pháp' },
      ]);
    }

    const data: Prisma.GrammarPointUpdateInput = {};
    const copyable = [
      'title',
      'explanation',
      'structure',
      'examples',
      'exceptions',
      'displayOrder',
    ] as const;

    for (const key of copyable) {
      if (input[key] !== undefined) {
        (data as Record<string, unknown>)[key] = input[key];
      }
    }

    if (input.levelId !== undefined) {
      data.level = input.levelId ? { connect: { id: input.levelId } } : { disconnect: true };
    }

    return this.grammar.update(id, data);
  }

  /**
   * Attaches a grammar point to a lesson (P4-06). Links are authoring data, so they follow the same
   * DRAFT-only freeze as modules, lessons, exercises and vocabulary (DEC-024); the point must also be
   * active and belong to the course language.
   */
  async attachToLesson(
    lessonId: string,
    input: AttachLessonGrammarDto
  ): Promise<LessonGrammarLinkRecord> {
    const lesson = await this.grammar.findLessonGrammarContext(lessonId);

    if (!lesson) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Bài học không tồn tại');
    }

    if (lesson.courseStatus !== 'DRAFT') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Chỉ có thể gắn ngữ pháp khi khóa học ở trạng thái DRAFT'
      );
    }

    const point = await this.grammar.findGrammarTarget(input.grammarPointId);

    if (!point) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Điểm ngữ pháp không tồn tại');
    }

    const errors: FieldError[] = [];

    if (!point.isActive) {
      errors.push({ field: 'grammarPointId', message: 'Điểm ngữ pháp đã ngừng sử dụng' });
    }

    if (point.languageId !== lesson.languageId) {
      errors.push({
        field: 'grammarPointId',
        message: 'Điểm ngữ pháp không thuộc ngôn ngữ của khóa học',
      });
    }

    if (errors.length > 0) {
      throw new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu ngữ pháp không hợp lệ', errors);
    }

    const displayOrder =
      input.displayOrder ?? (await this.grammar.findLastLinkDisplayOrder(lessonId)) + 1;

    return this.grammar.attachToLesson(lessonId, input.grammarPointId, displayOrder);
  }

  /** Detaches a grammar point from a lesson; DRAFT-only like attach (DEC-024). */
  async detachFromLesson(lessonId: string, grammarPointId: string): Promise<{ removed: true }> {
    const lesson = await this.grammar.findLessonGrammarContext(lessonId);

    if (!lesson) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Bài học không tồn tại');
    }

    if (lesson.courseStatus !== 'DRAFT') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Chỉ có thể bỏ ngữ pháp khi khóa học ở trạng thái DRAFT'
      );
    }

    const removed = await this.grammar.detachFromLesson(lessonId, grammarPointId);

    if (!removed) {
      throw new AppException(
        ERROR_CODES.RESOURCE_NOT_FOUND,
        'Điểm ngữ pháp chưa được gắn vào bài học này'
      );
    }

    return { removed: true };
  }
}
