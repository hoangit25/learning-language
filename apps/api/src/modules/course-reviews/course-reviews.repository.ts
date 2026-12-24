import { Injectable } from '@nestjs/common';
import type { ReviewDecision } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { COURSE_SELECT, type CourseRecord } from '../courses/course.types';

import { REVIEW_SELECT, type ReviewRecord } from './review.types';

export interface ReviewedCourse {
  course: CourseRecord;
  review: ReviewRecord;
}

@Injectable()
export class CourseReviewsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findCourseById(id: string): Promise<CourseRecord | null> {
    return this.prisma.course.findUnique({ where: { id }, select: COURSE_SELECT });
  }

  /** DRAFT -> IN_REVIEW, only when the caller is the stored author. */
  async submitForReview(courseId: string, authorId: string): Promise<CourseRecord | null> {
    return this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.course.updateMany({
        where: { id: courseId, authorId, status: 'DRAFT' },
        data: { status: 'IN_REVIEW' },
      });

      if (updated.count === 0) {
        return null;
      }

      return transaction.course.findUniqueOrThrow({
        where: { id: courseId },
        select: COURSE_SELECT,
      });
    });
  }

  /**
   * IN_REVIEW -> APPROVED (approval) or IN_REVIEW -> DRAFT (rejection, DEC-027), creating an
   * immutable review record in the same transaction.
   */
  async reviewCourse(
    courseId: string,
    reviewerId: string,
    decision: ReviewDecision,
    comment: string | null
  ): Promise<ReviewedCourse | null> {
    return this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.course.updateMany({
        where: { id: courseId, status: 'IN_REVIEW' },
        data: { status: decision === 'APPROVED' ? 'APPROVED' : 'DRAFT' },
      });

      if (updated.count === 0) {
        return null;
      }

      const review = await transaction.contentReview.create({
        data: { courseId, reviewerId, decision, comment },
        select: REVIEW_SELECT,
      });

      const course = await transaction.course.findUniqueOrThrow({
        where: { id: courseId },
        select: COURSE_SELECT,
      });

      return { course, review };
    });
  }
}
