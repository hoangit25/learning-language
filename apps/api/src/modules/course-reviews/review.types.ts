import { Prisma } from '@prisma/client';

/** Public projection of a review record (DEC-027). */
export const REVIEW_SELECT = {
  id: true,
  courseId: true,
  reviewerId: true,
  decision: true,
  comment: true,
  createdAt: true,
} satisfies Prisma.ContentReviewSelect;

export type ReviewRecord = Prisma.ContentReviewGetPayload<{ select: typeof REVIEW_SELECT }>;
