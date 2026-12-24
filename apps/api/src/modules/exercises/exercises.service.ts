import { Injectable } from '@nestjs/common';
import { Prisma, type ExerciseType } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import type { CreateExerciseDto, UpdateExerciseDto } from './dto/exercise.dto';
import { validateExerciseContent } from './exercise-content';
import type { ExerciseRecord } from './exercise.types';
import { ExercisesRepository } from './exercises.repository';

@Injectable()
export class ExercisesService {
  constructor(private readonly exercises: ExercisesRepository) {}

  async create(lessonId: string, input: CreateExerciseDto): Promise<ExerciseRecord> {
    const lesson = await this.exercises.findLessonWithCourseStatus(lessonId);

    if (!lesson) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Bài học không tồn tại');
    }

    if (lesson.courseStatus !== 'DRAFT') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Chỉ có thể thêm bài tập khi khóa học ở trạng thái DRAFT'
      );
    }

    const content = this.validatedContent(input.type, input.options, input.correctAnswer);

    return this.exercises.create({
      lessonId,
      type: input.type as ExerciseType,
      prompt: input.prompt,
      options: content.options,
      correctAnswer: content.correctAnswer,
      explanation: input.explanation ?? null,
      points: input.points ?? 1,
      displayOrder: input.displayOrder ?? 0,
    });
  }

  async update(id: string, input: UpdateExerciseDto): Promise<ExerciseRecord> {
    const row = await this.exercises.findExerciseWithCourseStatus(id);

    if (!row) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Bài tập không tồn tại');
    }

    if (row.courseStatus !== 'DRAFT') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Chỉ có thể chỉnh sửa bài tập khi khóa học ở trạng thái DRAFT'
      );
    }

    const content = this.validatedContent(
      input.type ?? row.exercise.type,
      input.options !== undefined ? input.options : row.exercise.options,
      input.correctAnswer !== undefined ? input.correctAnswer : row.exercise.correctAnswer
    );

    const data: Prisma.ExerciseUpdateInput = {
      options: content.options === null ? Prisma.DbNull : content.options,
      correctAnswer: content.correctAnswer,
    };
    const copyable = ['type', 'prompt', 'explanation', 'points', 'displayOrder'] as const;

    for (const key of copyable) {
      if (input[key] !== undefined) {
        (data as Record<string, unknown>)[key] = input[key];
      }
    }

    return this.exercises.update(id, data);
  }

  private validatedContent(
    type: string,
    options: unknown,
    correctAnswer: unknown
  ): { options: Prisma.InputJsonValue | null; correctAnswer: Prisma.InputJsonValue } {
    const { content, errors } = validateExerciseContent(type, options, correctAnswer);

    if (!content) {
      throw new AppException(ERROR_CODES.VALIDATION_ERROR, 'Nội dung bài tập không hợp lệ', errors);
    }

    return content;
  }
}
