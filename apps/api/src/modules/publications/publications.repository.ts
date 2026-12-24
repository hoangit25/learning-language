import { Injectable } from '@nestjs/common';
import { Prisma, type CourseStatus } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { COURSE_SELECT, type CourseRecord } from '../courses/course.types';

import {
  LESSON_VERSION_SELECT,
  PUBLICATION_SELECT,
  type LessonVersionRecord,
  type PublicationRecord,
} from './publication.types';

export interface LessonSnapshotSource {
  id: string;
  version: number;
  title: string;
  summary: string | null;
  contentBlocks: Prisma.JsonValue;
  estimatedMinutes: number;
}

export interface CourseForPublish {
  id: string;
  status: CourseStatus;
  version: number;
  publishedAt: Date | null;
  modules: Array<{ lessons: LessonSnapshotSource[] }>;
}

export interface PublicationPage {
  items: PublicationRecord[];
  total: number;
}

export interface LessonVersionPage {
  items: LessonVersionRecord[];
  total: number;
}

@Injectable()
export class PublicationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findCourseForPublish(id: string): Promise<CourseForPublish | null> {
    return this.prisma.course.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        version: true,
        publishedAt: true,
        modules: {
          select: {
            lessons: {
              select: {
                id: true,
                version: true,
                title: true,
                summary: true,
                contentBlocks: true,
                estimatedMinutes: true,
              },
            },
          },
        },
      },
    });
  }

  /**
   * Publishes an APPROVED course: sets the status, published_at and version, snapshots every
   * lesson into `lesson_versions`, flags the content as published and appends publication history
   * - all in one transaction (DEC-028).
   */
  async publish(
    courseId: string,
    publisherId: string,
    version: number,
    lessons: LessonSnapshotSource[],
    publishedAt: Date
  ): Promise<CourseRecord | null> {
    return this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.course.updateMany({
        where: { id: courseId, status: 'APPROVED' },
        data: { status: 'PUBLISHED', publishedAt, version },
      });

      if (updated.count === 0) {
        return null;
      }

      if (lessons.length > 0) {
        await transaction.lessonVersion.createMany({
          data: lessons.map((lesson) => ({
            lessonId: lesson.id,
            version: lesson.version,
            title: lesson.title,
            summary: lesson.summary,
            contentBlocks: lesson.contentBlocks as Prisma.InputJsonValue,
            estimatedMinutes: lesson.estimatedMinutes,
            publishedAt,
          })),
          skipDuplicates: true,
        });
      }

      await transaction.courseModule.updateMany({
        where: { courseId },
        data: { isPublished: true },
      });

      await transaction.lesson.updateMany({
        where: { module: { courseId } },
        data: { isPublished: true },
      });

      await transaction.exercise.updateMany({
        where: { lesson: { module: { courseId } } },
        data: { isPublished: true },
      });

      await transaction.publicationHistory.create({
        data: { courseId, publishedById: publisherId, version, publishedAt },
      });

      return transaction.course.findUniqueOrThrow({
        where: { id: courseId },
        select: COURSE_SELECT,
      });
    });
  }

  async courseExists(id: string): Promise<boolean> {
    const row = await this.prisma.course.findUnique({ where: { id }, select: { id: true } });

    return row !== null;
  }

  async lessonExists(id: string): Promise<boolean> {
    const row = await this.prisma.lesson.findUnique({ where: { id }, select: { id: true } });

    return row !== null;
  }

  async listPublications(courseId: string, skip: number, take: number): Promise<PublicationPage> {
    const where = { courseId };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.publicationHistory.findMany({
        where,
        select: PUBLICATION_SELECT,
        orderBy: [{ publishedAt: 'desc' }],
        skip,
        take,
      }),
      this.prisma.publicationHistory.count({ where }),
    ]);

    return { items, total };
  }

  async listLessonVersions(
    lessonId: string,
    skip: number,
    take: number
  ): Promise<LessonVersionPage> {
    const where = { lessonId };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.lessonVersion.findMany({
        where,
        select: LESSON_VERSION_SELECT,
        orderBy: [{ version: 'desc' }],
        skip,
        take,
      }),
      this.prisma.lessonVersion.count({ where }),
    ]);

    return { items, total };
  }
}
