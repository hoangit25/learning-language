import { Injectable } from '@nestjs/common';
import { Prisma, type CourseStatus } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import {
  LESSON_SNAPSHOT_SELECT,
  PUBLISHED_LESSON_CONTEXT_SELECT,
  type LessonSnapshotRecord,
  type PublishedLessonContextRecord,
} from './lesson-player.types';
import { LESSON_SELECT, type LessonRecord } from './lesson.types';

export interface ModuleWithCourse {
  id: string;
  course: { id: string; status: CourseStatus };
}

export interface LessonWithCourse {
  lesson: LessonRecord;
  courseStatus: CourseStatus;
}

export interface CreateLessonData {
  moduleId: string;
  title: string;
  slug: string;
  summary: string | null;
  contentBlocks: Prisma.InputJsonValue;
  estimatedMinutes: number;
  displayOrder: number;
}

@Injectable()
export class LessonsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findModuleWithCourse(moduleId: string): Promise<ModuleWithCourse | null> {
    return this.prisma.courseModule.findUnique({
      where: { id: moduleId },
      select: {
        id: true,
        course: { select: { id: true, status: true } },
      },
    });
  }

  async findLessonWithCourse(lessonId: string): Promise<LessonWithCourse | null> {
    const row = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: {
        ...LESSON_SELECT,
        module: { select: { course: { select: { status: true } } } },
      },
    });

    if (!row) {
      return null;
    }

    const { module, ...lesson } = row;

    return { lesson, courseStatus: module.course.status };
  }

  /** Learner-side lesson lookup (P4-04): lesson, module and course together. */
  async findPublishedLessonContext(lessonId: string): Promise<PublishedLessonContextRecord | null> {
    return this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: PUBLISHED_LESSON_CONTEXT_SELECT,
    });
  }

  /** Reads the immutable snapshot for the lesson version the learner must see (DEC-028). */
  async findSnapshot(lessonId: string, version: number): Promise<LessonSnapshotRecord | null> {
    return this.prisma.lessonVersion.findUnique({
      where: { lessonId_version: { lessonId, version } },
      select: LESSON_SNAPSHOT_SELECT,
    });
  }

  async createLesson(data: CreateLessonData): Promise<LessonRecord> {
    try {
      return await this.prisma.lesson.create({ data, select: LESSON_SELECT });
    } catch (error) {
      this.rethrowDuplicate(error);
      throw error;
    }
  }

  async updateLesson(id: string, data: Prisma.LessonUpdateInput): Promise<LessonRecord> {
    try {
      return await this.prisma.lesson.update({ where: { id }, data, select: LESSON_SELECT });
    } catch (error) {
      this.rethrowDuplicate(error);
      throw error;
    }
  }

  private rethrowDuplicate(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Slug đã được sử dụng trong module này'
      );
    }
  }
}
