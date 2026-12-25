import type { Prisma, CourseStatus } from '@prisma/client';

/** Learner-facing enrollment row (P4-03): the course is trimmed to a catalogue-like card. */
export const ENROLLMENT_SELECT = {
  id: true,
  status: true,
  enrolledAt: true,
  lastAccessedAt: true,
  completedAt: true,
  course: {
    select: {
      id: true,
      title: true,
      slug: true,
      thumbnailUrl: true,
      isFree: true,
      priceVnd: true,
      estimatedHours: true,
      language: { select: { id: true, code: true, name: true } },
      level: { select: { id: true, code: true, name: true } },
    },
  },
} satisfies Prisma.EnrollmentSelect;

export type EnrollmentRecord = Prisma.EnrollmentGetPayload<{ select: typeof ENROLLMENT_SELECT }>;

/**
 * Access granted by an enrollment before Phase 6 entitlements exist (DEC-029). Free courses grant
 * `full`; paid courses are enrollable but stay behind the paywall until a subscription is verified.
 */
export type CourseAccess = 'full' | 'payment_required';

export interface EnrollmentResult {
  enrollment: EnrollmentRecord;
  access: CourseAccess;
  created: boolean;
}

/** Enrollment list item: the stored row plus the access it currently grants. */
export type MyEnrollment = EnrollmentRecord & { access: CourseAccess };

/** Minimal course projection used to decide whether an enrollment is allowed. */
export interface CourseEnrollmentTarget {
  id: string;
  status: CourseStatus;
  isFree: boolean;
}
