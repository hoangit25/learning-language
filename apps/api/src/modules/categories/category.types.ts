import { Prisma } from '@prisma/client';

/** Public projection of a category row (P3-03). */
export const CATEGORY_SELECT = {
  id: true,
  parentId: true,
  name: true,
  slug: true,
  description: true,
  displayOrder: true,
  isActive: true,
} satisfies Prisma.CourseCategorySelect;

export type CategoryRecord = Prisma.CourseCategoryGetPayload<{
  select: typeof CATEGORY_SELECT;
}>;

export interface CategoryNode extends CategoryRecord {
  /** Direct children, ordered by displayOrder then name. */
  children: CategoryNode[];
}
