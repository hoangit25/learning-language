import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import { GrammarRepository } from '../grammar/grammar.repository';
import { VocabularyRepository } from '../vocabulary/vocabulary.repository';

import type { CreateLessonDto, UpdateLessonDto } from './dto/lesson.dto';
import { validateLessonBlocks } from './lesson-blocks';
import type {
  CourseAccess,
  LessonGrammarList,
  LessonPlayer,
  LessonVocabularyList,
  PublishedLessonContextRecord,
} from './lesson-player.types';
import type { LessonRecord } from './lesson.types';
import { LessonsRepository } from './lessons.repository';

/** Lesson authoring (P3-06) with the approved block format v1 (DEC-025). */
@Injectable()
export class LessonsService {
  constructor(
    private readonly lessons: LessonsRepository,
    private readonly enrollments: EnrollmentsService,
    private readonly vocabulary: VocabularyRepository,
    private readonly grammar: GrammarRepository
  ) {}

  async create(moduleId: string, input: CreateLessonDto): Promise<LessonRecord> {
    const courseModule = await this.lessons.findModuleWithCourse(moduleId);

    if (!courseModule) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Module không tồn tại');
    }

    if (courseModule.course.status !== 'DRAFT') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Chỉ có thể thêm bài học khi khóa học ở trạng thái DRAFT'
      );
    }

    const blocks = this.validatedBlocks(input.contentBlocks);

    return this.lessons.createLesson({
      moduleId,
      title: input.title,
      slug: input.slug,
      summary: input.summary ?? null,
      contentBlocks: blocks,
      estimatedMinutes: input.estimatedMinutes ?? 0,
      displayOrder: input.displayOrder ?? 0,
    });
  }

  async update(lessonId: string, input: UpdateLessonDto): Promise<LessonRecord> {
    const row = await this.lessons.findLessonWithCourse(lessonId);

    if (!row) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Bài học không tồn tại');
    }

    if (row.courseStatus !== 'DRAFT') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Chỉ có thể chỉnh sửa bài học khi khóa học ở trạng thái DRAFT'
      );
    }

    const data: Prisma.LessonUpdateInput = {};
    const copyable = ['title', 'slug', 'summary', 'estimatedMinutes', 'displayOrder'] as const;

    for (const key of copyable) {
      if (input[key] !== undefined) {
        (data as Record<string, unknown>)[key] = input[key];
      }
    }

    if (input.contentBlocks !== undefined) {
      data.contentBlocks = this.validatedBlocks(input.contentBlocks);
    }

    return this.lessons.updateLesson(lessonId, data);
  }

  private validatedBlocks(input: unknown[]): Prisma.InputJsonValue {
    const { blocks, errors } = validateLessonBlocks(input);

    if (errors.length > 0) {
      throw new AppException(ERROR_CODES.VALIDATION_ERROR, 'Nội dung bài học không hợp lệ', errors);
    }

    return blocks as unknown as Prisma.InputJsonValue;
  }

  /**
   * Lesson player read (P4-04). Only published lessons of published (or archived, DEC-024) courses are
   * visible; the caller must hold an enrollment that grants `full` access (DEC-029). Content prefers
   * the immutable snapshot of the lesson version (DEC-028) and only falls back to the live row when a
   * legacy lesson has no snapshot yet.
   */
  async getForLearner(lessonId: string, userId: string): Promise<LessonPlayer> {
    const { context, enrollmentId, access } = await this.resolveLearnerAccess(lessonId, userId);

    const snapshot = await this.lessons.findSnapshot(context.id, context.version);

    await this.enrollments.markLessonAccessed(enrollmentId);

    return {
      lesson: {
        id: context.id,
        title: context.title,
        slug: context.slug,
        summary: context.summary,
        estimatedMinutes: context.estimatedMinutes,
        displayOrder: context.displayOrder,
        contentVersion: context.contentVersion,
        version: context.version,
      },
      content: snapshot
        ? {
            version: snapshot.version,
            source: 'snapshot',
            publishedAt: snapshot.publishedAt,
            blocks: snapshot.contentBlocks,
          }
        : {
            version: context.version,
            source: 'live',
            publishedAt: context.module.course.publishedAt,
            blocks: context.contentBlocks,
          },
      course: context.module.course,
      module: { id: context.module.id, title: context.module.title },
      access,
    };
  }

  /**
   * Vocabulary study list of a published lesson (P4-05). It reuses the lesson-player access gate, so
   * enrollment, ARCHIVED and paid-course rules stay identical. Vocabulary rows are served live
   * (inactive entries are filtered out) exactly like exercises; DEC-028 snapshots the lesson body
   * only, which docs/06 records as a known limitation.
   */
  async listVocabularyForLearner(lessonId: string, userId: string): Promise<LessonVocabularyList> {
    const { context, enrollmentId, access } = await this.resolveLearnerAccess(lessonId, userId);

    const links = await this.vocabulary.findActiveForLesson(context.id);

    await this.enrollments.markLessonAccessed(enrollmentId);

    return {
      lesson: {
        id: context.id,
        title: context.title,
        slug: context.slug,
        version: context.version,
      },
      course: {
        id: context.module.course.id,
        title: context.module.course.title,
        slug: context.module.course.slug,
        status: context.module.course.status,
        language: context.module.course.language,
      },
      module: { id: context.module.id, title: context.module.title },
      access,
      count: links.length,
      items: links.map((link) => ({ displayOrder: link.displayOrder, ...link.vocabulary })),
    };
  }

  /**
   * Grammar study list of a published lesson (P4-06). It reuses the lesson-player access gate; grammar
   * rows are served live (inactive points filtered out) exactly like vocabulary and exercises, because
   * DEC-028 snapshots the lesson body only.
   */
  async listGrammarForLearner(lessonId: string, userId: string): Promise<LessonGrammarList> {
    const { context, enrollmentId, access } = await this.resolveLearnerAccess(lessonId, userId);

    const links = await this.grammar.findActiveGrammarForLesson(context.id);

    await this.enrollments.markLessonAccessed(enrollmentId);

    return {
      lesson: {
        id: context.id,
        title: context.title,
        slug: context.slug,
        version: context.version,
      },
      course: {
        id: context.module.course.id,
        title: context.module.course.title,
        slug: context.module.course.slug,
        status: context.module.course.status,
        language: context.module.course.language,
      },
      module: { id: context.module.id, title: context.module.title },
      access,
      count: links.length,
      items: links.map((link) => ({ displayOrder: link.displayOrder, ...link.grammarPoint })),
    };
  }

  /**
   * Shared learner gate for every lesson resource (P4-04, P4-05, P4-06): published lesson/module/course,
   * course `PUBLISHED` or `ARCHIVED`, and an enrollment that grants `full` (DEC-029).
   */
  private async resolveLearnerAccess(
    lessonId: string,
    userId: string
  ): Promise<{
    context: PublishedLessonContextRecord;
    enrollmentId: string;
    access: CourseAccess;
  }> {
    const context = await this.lessons.findPublishedLessonContext(lessonId);

    if (
      !context ||
      !context.isPublished ||
      !context.module.isPublished ||
      (context.module.course.status !== 'PUBLISHED' && context.module.course.status !== 'ARCHIVED')
    ) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Không tìm thấy bài học đã xuất bản');
    }

    const { enrollmentId, access } = await this.enrollments.requireLessonAccess(
      userId,
      context.module.course
    );

    return { context, enrollmentId, access };
  }
}
