import { Injectable } from '@nestjs/common';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import {
  type PaginatedResult,
  paginated,
  resolvePageRequest,
} from '../../common/pagination/pagination';
import type { PaginationQueryDto } from '../../common/pagination/pagination-query.dto';

import { resolveCourseAccess } from './access-policy';
import type { EnrollmentResult, MyEnrollment } from './enrollment.types';
import { EnrollmentsRepository } from './enrollments.repository';

@Injectable()
export class EnrollmentsService {
  constructor(private readonly enrollments: EnrollmentsRepository) {}

  /**
   * Enrolls the caller in a PUBLISHED course (DEC-029). Unpublished courses are indistinguishable
   * from missing ones (404); ARCHIVED courses refuse new enrollments (409, DEC-024). A repeat call is
   * idempotent and reports `created: false`.
   */
  async enroll(userId: string, courseId: string): Promise<EnrollmentResult> {
    const course = await this.enrollments.findCourseTarget(courseId);

    if (course?.status === 'ARCHIVED') {
      throw new AppException(ERROR_CODES.RESOURCE_CONFLICT, 'Khóa học đã ngừng nhận ghi danh mới');
    }

    if (!course || course.status !== 'PUBLISHED') {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Không tìm thấy khóa học đã xuất bản');
    }

    const { enrollment, created } = await this.enrollments.create(userId, courseId);

    return { enrollment, access: resolveCourseAccess(course.isFree), created };
  }

  /** Lists the caller's enrollments, newest first, with the access each one currently grants. */
  async listMine(
    userId: string,
    query: PaginationQueryDto
  ): Promise<PaginatedResult<MyEnrollment>> {
    const { page, pageSize } = resolvePageRequest(query);

    const { items, total } = await this.enrollments.listForUser(
      userId,
      (page - 1) * pageSize,
      pageSize
    );

    return paginated(
      items.map((enrollment) => ({
        ...enrollment,
        access: resolveCourseAccess(enrollment.course.isFree),
      })),
      query,
      total
    );
  }
}
