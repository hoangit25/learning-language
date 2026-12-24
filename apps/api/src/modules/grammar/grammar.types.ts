import { Prisma } from '@prisma/client';

/** Public projection of a grammar point (P3-08). */
export const GRAMMAR_SELECT = {
  id: true,
  languageId: true,
  levelId: true,
  title: true,
  explanation: true,
  structure: true,
  examples: true,
  exceptions: true,
  displayOrder: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.GrammarPointSelect;

export type GrammarRecord = Prisma.GrammarPointGetPayload<{ select: typeof GRAMMAR_SELECT }>;
