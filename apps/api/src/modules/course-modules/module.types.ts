import { Prisma } from '@prisma/client';

/** Public projection of a course module (P3-05). */
export const MODULE_SELECT = {
  id: true,
  courseId: true,
  title: true,
  description: true,
  displayOrder: true,
  isPublished: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CourseModuleSelect;

export type CourseModuleRecord = Prisma.CourseModuleGetPayload<{
  select: typeof MODULE_SELECT;
}>;
