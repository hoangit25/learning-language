import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import type { CreateLessonDto, UpdateLessonDto } from './dto/lesson.dto';
import { validateLessonBlocks } from './lesson-blocks';
import type { LessonRecord } from './lesson.types';
import { LessonsRepository } from './lessons.repository';

/** Lesson authoring (P3-06) with the approved block format v1 (DEC-025). */
@Injectable()
export class LessonsService {
  constructor(private readonly lessons: LessonsRepository) {}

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
}
