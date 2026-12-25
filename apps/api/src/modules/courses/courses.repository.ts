import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import {
  COURSE_SELECT,
  PUBLIC_COURSE_CARD_SELECT,
  PUBLIC_COURSE_DETAIL_SELECT,
  type CourseRecord,
  type PublicCourseCard,
  type PublicCourseDetailRecord,
} from './course.types';

/** Catalogue filters accepted by the public course list (P4-01); every field is optional. */
export interface PublishedCourseFilters {
  languageId?: string;
  levelId?: string;
  categoryId?: string;
  isFree?: boolean;
  search?: string;
}

export interface PublishedCoursePage {
  items: PublicCourseCard[];
  total: number;
}

export interface CreateCourseData {
  languageId: string;
  categoryId: string | null;
  levelId: string | null;
  authorId: string;
  title: string;
  slug: string;
  description: string;
  shortDescription: string | null;
  thumbnailUrl: string | null;
  isFree: boolean;
  priceVnd: number;
  estimatedHours: number | null;
  learningObjectives: string[];
  prerequisites: string[];
}

@Injectable()
export class CoursesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async isLanguageActive(languageId: string): Promise<boolean> {
    const count = await this.prisma.language.count({
      where: { id: languageId, isActive: true },
    });

    return count > 0;
  }

  async isCategoryOfLanguage(categoryId: string, languageId: string): Promise<boolean> {
    const row = await this.prisma.courseCategory.findFirst({
      where: { id: categoryId, languageId, isActive: true },
      select: { id: true },
    });

    return row !== null;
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

  async create(data: CreateCourseData): Promise<CourseRecord> {
    try {
      return await this.prisma.course.create({
        data,
        select: COURSE_SELECT,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ERROR_CODES.RESOURCE_CONFLICT,
          'Slug đã được sử dụng cho ngôn ngữ này'
        );
      }

      throw error;
    }
  }

  /**
   * Public catalogue read (P4-01). Only PUBLISHED courses are visible: DRAFT, IN_REVIEW, APPROVED and
   * ARCHIVED rows never reach learners (DEC-024). Newest publication first, then title for determinism.
   */
  async findPublishedPage(
    filters: PublishedCourseFilters,
    skip: number,
    take: number
  ): Promise<PublishedCoursePage> {
    const where: Prisma.CourseWhereInput = { status: 'PUBLISHED' };

    if (filters.languageId) {
      where.languageId = filters.languageId;
    }

    if (filters.levelId) {
      where.levelId = filters.levelId;
    }

    if (filters.categoryId) {
      where.categoryId = filters.categoryId;
    }

    if (filters.isFree !== undefined) {
      where.isFree = filters.isFree;
    }

    if (filters.search) {
      where.title = { contains: filters.search, mode: 'insensitive' };
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.course.findMany({
        where,
        select: PUBLIC_COURSE_CARD_SELECT,
        orderBy: [{ publishedAt: { sort: 'desc', nulls: 'last' } }, { title: 'asc' }],
        skip,
        take,
      }),
      this.prisma.course.count({ where }),
    ]);

    return { items, total };
  }

  async findById(id: string): Promise<CourseRecord | null> {
    return this.prisma.course.findUnique({
      where: { id },
      select: COURSE_SELECT,
    });
  }

  /**
   * Public detail read (P4-02). The status filter is part of the query, so unpublished courses are
   * indistinguishable from missing ones; only published modules and lessons are included in the
   * curriculum outline.
   */
  async findPublishedDetail(id: string): Promise<PublicCourseDetailRecord | null> {
    return this.prisma.course.findFirst({
      where: { id, status: 'PUBLISHED' },
      select: PUBLIC_COURSE_DETAIL_SELECT,
    });
  }

  async update(id: string, data: Prisma.CourseUpdateInput): Promise<CourseRecord> {
    try {
      return await this.prisma.course.update({
        where: { id },
        data,
        select: COURSE_SELECT,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(
          ERROR_CODES.RESOURCE_CONFLICT,
          'Slug đã được sử dụng cho ngôn ngữ này'
        );
      }

      throw error;
    }
  }
}
