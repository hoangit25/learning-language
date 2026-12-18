import { Prisma } from '@prisma/client';

/** Public projection of a framework (P3-02). */
export const FRAMEWORK_SELECT = {
  id: true,
  code: true,
  name: true,
  description: true,
  isActive: true,
} satisfies Prisma.LearningFrameworkSelect;

export type PublicFramework = Prisma.LearningFrameworkGetPayload<{
  select: typeof FRAMEWORK_SELECT;
}>;

/** Public projection of a proficiency level. */
export const LEVEL_SELECT = {
  id: true,
  code: true,
  name: true,
  description: true,
  displayOrder: true,
  minScore: true,
  maxScore: true,
  isActive: true,
} satisfies Prisma.ProficiencyLevelSelect;

export type PublicLevel = Prisma.ProficiencyLevelGetPayload<{ select: typeof LEVEL_SELECT }>;

export interface PublicFrameworkVersion {
  id: string;
  version: string;
  name: string | null;
  levels: PublicLevel[];
}

export interface PublicFrameworkWithLevels extends PublicFramework {
  versions: PublicFrameworkVersion[];
}
