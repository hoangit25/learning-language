import { Prisma } from '@prisma/client';

/** Admin projection of a course (P3-04). */
export const COURSE_SELECT = {
  id: true,
  languageId: true,
  categoryId: true,
  levelId: true,
  authorId: true,
  title: true,
  slug: true,
  description: true,
  shortDescription: true,
  thumbnailUrl: true,
  status: true,
  isFree: true,
  priceVnd: true,
  estimatedHours: true,
  learningObjectives: true,
  prerequisites: true,
  publishedAt: true,
  version: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CourseSelect;

export type CourseRecord = Prisma.CourseGetPayload<{ select: typeof COURSE_SELECT }>;
