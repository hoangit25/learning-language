import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES, type FieldError } from '../../common/http/error-codes';
import {
  type PaginatedResult,
  paginated,
  resolvePageRequest,
} from '../../common/pagination/pagination';

import type {
  CourseRecord,
  PublicCourseCard,
  PublicCourseDetail,
  PublicCourseDetailRecord,
} from './course.types';
import { CoursesRepository } from './courses.repository';
import type { CourseCatalogueQueryDto } from './dto/course-catalogue-query.dto';
import type { CreateCourseDto, UpdateCourseDto } from './dto/course.dto';

@Injectable()
export class CoursesService {
  constructor(private readonly courses: CoursesRepository) {}

  /** Public catalogue read (P4-01): published courses only, newest publication first. */
  async listPublished(query: CourseCatalogueQueryDto): Promise<PaginatedResult<PublicCourseCard>> {
    const { page, pageSize } = resolvePageRequest(query);
    const search = query.q?.trim();

    const { items, total } = await this.courses.findPublishedPage(
      {
        languageId: query.languageId,
        levelId: query.levelId,
        categoryId: query.categoryId,
        isFree: query.isFree,
        search: search ? search : undefined,
      },
      (page - 1) * pageSize,
      pageSize
    );

    return paginated(items, query, total);
  }

  /**
   * Public detail read (P4-02). Unpublished, archived and unknown ids all resolve to the same 404 so
   * the endpoint never confirms that an outer-status course exists.
   */
  async getPublishedDetail(id: string): Promise<PublicCourseDetail> {
    const course = await this.courses.findPublishedDetail(id);

    if (!course) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Không tìm thấy khóa học đã xuất bản');
    }

    return toPublicCourseDetail(course);
  }

  async create(input: CreateCourseDto, authorId: string): Promise<CourseRecord> {
    await this.validateReferences(
      input.languageId,
      input.categoryId ?? null,
      input.levelId ?? null
    );

    const priceVnd = input.priceVnd ?? 0;
    this.assertPrice(input.isFree, priceVnd);

    return this.courses.create({
      languageId: input.languageId,
      categoryId: input.categoryId ?? null,
      levelId: input.levelId ?? null,
      authorId,
      title: input.title,
      slug: input.slug,
      description: input.description,
      shortDescription: input.shortDescription ?? null,
      thumbnailUrl: input.thumbnailUrl ?? null,
      isFree: input.isFree,
      priceVnd,
      estimatedHours: input.estimatedHours ?? null,
      learningObjectives: input.learningObjectives,
      prerequisites: input.prerequisites ?? [],
    });
  }

  async update(id: string, input: UpdateCourseDto): Promise<CourseRecord> {
    const course = await this.courses.findById(id);

    if (!course) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Khóa học không tồn tại');
    }

    // DEC-024: only DRAFT courses accept edits; workflow transitions belong to P3-10/P3-11.
    if (course.status !== 'DRAFT') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Chỉ có thể chỉnh sửa khóa học ở trạng thái DRAFT'
      );
    }

    await this.validateReferences(
      course.languageId,
      input.categoryId ?? null,
      input.levelId ?? null
    );

    const isFree = input.isFree ?? course.isFree;
    const priceVnd = input.priceVnd ?? course.priceVnd;
    this.assertPrice(isFree, priceVnd);

    const data: Prisma.CourseUpdateInput = {};
    const copyable = [
      'title',
      'slug',
      'description',
      'shortDescription',
      'thumbnailUrl',
      'isFree',
      'priceVnd',
      'estimatedHours',
      'learningObjectives',
      'prerequisites',
    ] as const;

    for (const key of copyable) {
      if (input[key] !== undefined) {
        (data as Record<string, unknown>)[key] = input[key];
      }
    }

    if (input.categoryId !== undefined) {
      data.category = input.categoryId
        ? { connect: { id: input.categoryId } }
        : { disconnect: true };
    }

    if (input.levelId !== undefined) {
      data.level = input.levelId ? { connect: { id: input.levelId } } : { disconnect: true };
    }

    return this.courses.update(id, data);
  }

  private async validateReferences(
    languageId: string,
    categoryId: string | null,
    levelId: string | null
  ): Promise<void> {
    if (!(await this.courses.isLanguageActive(languageId))) {
      throw this.invalid('languageId', 'Ngôn ngữ không tồn tại hoặc đã ngừng hoạt động');
    }

    if (categoryId && !(await this.courses.isCategoryOfLanguage(categoryId, languageId))) {
      throw this.invalid('categoryId', 'Danh mục không thuộc ngôn ngữ của khóa học');
    }

    if (levelId && !(await this.courses.isLevelOfLanguage(levelId, languageId))) {
      throw this.invalid('levelId', 'Cấp độ không thuộc ngôn ngữ của khóa học');
    }
  }

  private assertPrice(isFree: boolean, priceVnd: number): void {
    if (isFree && priceVnd > 0) {
      throw this.invalid('priceVnd', 'Khóa học miễn phí phải có giá 0');
    }

    if (!isFree && priceVnd <= 0) {
      throw this.invalid('priceVnd', 'Khóa học trả phí phải có giá lớn hơn 0');
    }
  }

  private invalid(field: string, message: string): AppException {
    const details: FieldError[] = [{ field, message }];

    return new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu khóa học không hợp lệ', details);
  }
}

/** Folds the flat curriculum rows into the documented detail response (P4-02). */
function toPublicCourseDetail(course: PublicCourseDetailRecord): PublicCourseDetail {
  const { modules, ...rest } = course;
  const lessons = modules.flatMap((module) => module.lessons);

  return {
    ...rest,
    curriculum: {
      moduleCount: modules.length,
      lessonCount: lessons.length,
      totalEstimatedMinutes: lessons.reduce((total, lesson) => total + lesson.estimatedMinutes, 0),
      modules,
    },
  };
}
