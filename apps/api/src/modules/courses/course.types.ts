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

/**
 * Curriculum outline entry (P4-02). Only published lessons of published modules are exposed; lesson
 * bodies (`content_blocks`) and exercise answers stay behind the enrollment-gated player (P4-04).
 */
export const PUBLIC_LESSON_OUTLINE_SELECT = {
  id: true,
  title: true,
  slug: true,
  summary: true,
  estimatedMinutes: true,
  displayOrder: true,
  version: true,
} satisfies Prisma.LessonSelect;

export const PUBLIC_MODULE_OUTLINE_SELECT = {
  id: true,
  title: true,
  description: true,
  displayOrder: true,
  lessons: {
    where: { isPublished: true },
    orderBy: [{ displayOrder: 'asc' }, { title: 'asc' }],
    select: PUBLIC_LESSON_OUTLINE_SELECT,
  },
} satisfies Prisma.CourseModuleSelect;

/**
 * Public course detail (P4-02). Same exclusions as the catalogue card plus the published curriculum
 * outline; `authorId`, `status` and timestamps never leave the server.
 */
export const PUBLIC_COURSE_DETAIL_SELECT = {
  id: true,
  title: true,
  slug: true,
  description: true,
  shortDescription: true,
  thumbnailUrl: true,
  isFree: true,
  priceVnd: true,
  estimatedHours: true,
  learningObjectives: true,
  prerequisites: true,
  publishedAt: true,
  version: true,
  language: { select: { id: true, code: true, name: true, nativeName: true } },
  category: { select: { id: true, name: true, slug: true } },
  level: { select: { id: true, code: true, name: true } },
  modules: {
    where: { isPublished: true },
    orderBy: [{ displayOrder: 'asc' }, { title: 'asc' }],
    select: PUBLIC_MODULE_OUTLINE_SELECT,
  },
} satisfies Prisma.CourseSelect;

export type PublicCourseDetailRecord = Prisma.CourseGetPayload<{
  select: typeof PUBLIC_COURSE_DETAIL_SELECT;
}>;

/** Response shape of `GET /api/v1/courses/:id`; modules are nested under `curriculum`. */
export interface PublicCourseDetail extends Omit<PublicCourseDetailRecord, 'modules'> {
  curriculum: {
    moduleCount: number;
    lessonCount: number;
    totalEstimatedMinutes: number;
    modules: PublicCourseDetailRecord['modules'];
  };
}
