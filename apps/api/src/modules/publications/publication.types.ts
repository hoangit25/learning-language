import { Prisma } from '@prisma/client';

/** Public projection of a lesson snapshot (DEC-028). */
export const LESSON_VERSION_SELECT = {
  id: true,
  lessonId: true,
  version: true,
  title: true,
  summary: true,
  contentBlocks: true,
  estimatedMinutes: true,
  publishedAt: true,
  createdAt: true,
} satisfies Prisma.LessonVersionSelect;

export type LessonVersionRecord = Prisma.LessonVersionGetPayload<{
  select: typeof LESSON_VERSION_SELECT;
}>;

/** Public projection of a publication record (DEC-028). */
export const PUBLICATION_SELECT = {
  id: true,
  courseId: true,
  publishedById: true,
  version: true,
  publishedAt: true,
} satisfies Prisma.PublicationHistorySelect;

export type PublicationRecord = Prisma.PublicationHistoryGetPayload<{
  select: typeof PUBLICATION_SELECT;
}>;
