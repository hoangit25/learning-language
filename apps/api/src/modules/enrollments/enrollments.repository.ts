import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';

import {
  ENROLLMENT_SELECT,
  type CourseEnrollmentTarget,
  type EnrollmentRecord,
} from './enrollment.types';

export interface EnrollmentPage {
  items: EnrollmentRecord[];
  total: number;
}

export interface CreatedEnrollment {
  enrollment: EnrollmentRecord;
  created: boolean;
}

@Injectable()
export class EnrollmentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findCourseTarget(courseId: string): Promise<CourseEnrollmentTarget | null> {
    return this.prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, status: true, isFree: true },
    });
  }

  async findForUser(userId: string, courseId: string): Promise<EnrollmentRecord | null> {
    return this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      select: ENROLLMENT_SELECT,
    });
  }

  /**
   * Creates the enrollment; a concurrent duplicate (P2002) resolves to the stored row so the endpoint
   * stays idempotent under retries.
   */
  async create(userId: string, courseId: string): Promise<CreatedEnrollment> {
    try {
      const enrollment = await this.prisma.enrollment.create({
        data: { userId, courseId },
        select: ENROLLMENT_SELECT,
      });

      return { enrollment, created: true };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const existing = await this.findForUser(userId, courseId);

        if (existing) {
          return { enrollment: existing, created: false };
        }
      }

      throw error;
    }
  }

  async listForUser(userId: string, skip: number, take: number): Promise<EnrollmentPage> {
    const where = { userId };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.enrollment.findMany({
        where,
        select: ENROLLMENT_SELECT,
        orderBy: [{ enrolledAt: 'desc' }, { id: 'asc' }],
        skip,
        take,
      }),
      this.prisma.enrollment.count({ where }),
    ]);

    return { items, total };
  }

  /** Records that the learner opened the course content (P4-04). */
  async markAccessed(enrollmentId: string, accessedAt: Date): Promise<void> {
    await this.prisma.enrollment.update({
      where: { id: enrollmentId },
      data: { lastAccessedAt: accessedAt },
    });
  }
}
