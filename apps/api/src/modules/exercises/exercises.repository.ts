import { Injectable } from '@nestjs/common';
import { Prisma, type CourseStatus, type ExerciseType } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';

import { EXERCISE_SELECT, type ExerciseRecord } from './exercise.types';

export interface LessonWithCourse {
  id: string;
  courseStatus: CourseStatus;
}

export interface ExerciseWithCourse {
  exercise: ExerciseRecord;
  courseStatus: CourseStatus | null;
}

export interface CreateExerciseData {
  lessonId: string;
  type: ExerciseType;
  prompt: string;
  options: Prisma.InputJsonValue | null;
  correctAnswer: Prisma.InputJsonValue;
  explanation: string | null;
  points: number;
  displayOrder: number;
}

@Injectable()
export class ExercisesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findLessonWithCourseStatus(lessonId: string): Promise<LessonWithCourse | null> {
    const row = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: {
        id: true,
        module: { select: { course: { select: { status: true } } } },
      },
    });

    if (!row) {
      return null;
    }

    return { id: row.id, courseStatus: row.module.course.status };
  }

  async findExerciseWithCourseStatus(id: string): Promise<ExerciseWithCourse | null> {
    const row = await this.prisma.exercise.findUnique({
      where: { id },
      select: {
        ...EXERCISE_SELECT,
        lesson: {
          select: { module: { select: { course: { select: { status: true } } } } },
        },
      },
    });

    if (!row) {
      return null;
    }

    const { lesson, ...exercise } = row;

    return {
      exercise,
      courseStatus: lesson?.module.course.status ?? null,
    };
  }

  async create(data: CreateExerciseData): Promise<ExerciseRecord> {
    return this.prisma.exercise.create({
      data: {
        ...data,
        options: data.options === null ? Prisma.DbNull : data.options,
      },
      select: EXERCISE_SELECT,
    });
  }

  async update(id: string, data: Prisma.ExerciseUpdateInput): Promise<ExerciseRecord> {
    return this.prisma.exercise.update({ where: { id }, data, select: EXERCISE_SELECT });
  }
}
