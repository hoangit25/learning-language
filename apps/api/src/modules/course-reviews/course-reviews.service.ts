import { Injectable } from '@nestjs/common';
import type { ReviewDecision } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import type { CourseRecord } from '../courses/course.types';

import { CourseReviewsRepository, type ReviewedCourse } from './course-reviews.repository';
import type { ReviewCourseDto } from './dto/review.dto';

@Injectable()
export class CourseReviewsService {
  constructor(private readonly reviews: CourseReviewsRepository) {}

  async submit(courseId: string, userId: string): Promise<CourseRecord> {
    const course = await this.reviews.findCourseById(courseId);

    if (!course) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Khóa học không tồn tại');
    }

    if (course.authorId !== userId) {
      throw new AppException(
        ERROR_CODES.PERMISSION_DENIED,
        'Chỉ tác giả mới có thể gửi duyệt khóa học này'
      );
    }

    if (course.status !== 'DRAFT') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Chỉ có thể gửi duyệt khóa học ở trạng thái DRAFT'
      );
    }

    const updated = await this.reviews.submitForReview(courseId, userId);

    if (!updated) {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Không thể gửi duyệt khóa học ở trạng thái hiện tại'
      );
    }

    return updated;
  }

  async review(
    courseId: string,
    reviewerId: string,
    input: ReviewCourseDto
  ): Promise<ReviewedCourse> {
    const course = await this.reviews.findCourseById(courseId);

    if (!course) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Khóa học không tồn tại');
    }

    if (course.status !== 'IN_REVIEW') {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Chỉ có thể duyệt khóa học ở trạng thái IN_REVIEW'
      );
    }

    if (course.authorId && course.authorId === reviewerId) {
      throw new AppException(
        ERROR_CODES.PERMISSION_DENIED,
        'Tác giả không được tự duyệt nội dung của mình'
      );
    }

    const comment = input.comment?.trim() ? input.comment.trim() : null;

    if (input.decision === 'REJECTED' && !comment) {
      throw new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu duyệt không hợp lệ', [
        { field: 'comment', message: 'Cần nêu lý do khi từ chối nội dung' },
      ]);
    }

    const result = await this.reviews.reviewCourse(
      courseId,
      reviewerId,
      input.decision as ReviewDecision,
      comment
    );

    if (!result) {
      throw new AppException(
        ERROR_CODES.RESOURCE_CONFLICT,
        'Không thể duyệt khóa học ở trạng thái hiện tại'
      );
    }

    return result;
  }
}
