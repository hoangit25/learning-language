import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import { COURSE_SELECT, type CourseRecord } from './course.types';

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

  async findById(id: string): Promise<CourseRecord | null> {
    return this.prisma.course.findUnique({
      where: { id },
      select: COURSE_SELECT,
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
