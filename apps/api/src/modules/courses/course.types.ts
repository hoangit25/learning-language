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

/**
 * Public catalogue card (P4-01). Published courses only and deliberately narrow: no author, no
 * workflow fields and no long description, which belongs to the course detail read (P4-02).
 */
export const PUBLIC_COURSE_CARD_SELECT = {
  id: true,
  title: true,
  slug: true,
  shortDescription: true,
  thumbnailUrl: true,
  isFree: true,
  priceVnd: true,
  estimatedHours: true,
  publishedAt: true,
  version: true,
  language: { select: { id: true, code: true, name: true } },
  category: { select: { id: true, name: true, slug: true } },
  level: { select: { id: true, code: true, name: true } },
} satisfies Prisma.CourseSelect;

export type PublicCourseCard = Prisma.CourseGetPayload<{
  select: typeof PUBLIC_COURSE_CARD_SELECT;
}>;
