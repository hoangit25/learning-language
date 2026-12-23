import { Prisma } from '@prisma/client';

/** Public projection of a lesson (P3-06). */
export const LESSON_SELECT = {
  id: true,
  moduleId: true,
  title: true,
  slug: true,
  summary: true,
  contentBlocks: true,
  contentVersion: true,
  estimatedMinutes: true,
  displayOrder: true,
  isPublished: true,
  version: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.LessonSelect;

export type LessonRecord = Prisma.LessonGetPayload<{ select: typeof LESSON_SELECT }>;
