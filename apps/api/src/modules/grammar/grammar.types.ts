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

/** Grammar row served to a learner in the lesson study list (P4-06). */
export const LEARNER_GRAMMAR_SELECT = {
  id: true,
  title: true,
  explanation: true,
  structure: true,
  examples: true,
  exceptions: true,
} satisfies Prisma.GrammarPointSelect;

export type LearnerGrammarRecord = Prisma.GrammarPointGetPayload<{
  select: typeof LEARNER_GRAMMAR_SELECT;
}>;

/** Lesson→grammar link returned by the admin attach endpoint. */
export const LESSON_GRAMMAR_LINK_SELECT = {
  id: true,
  lessonId: true,
  grammarPointId: true,
  displayOrder: true,
  createdAt: true,
  grammarPoint: { select: LEARNER_GRAMMAR_SELECT },
} satisfies Prisma.LessonGrammarSelect;

export type LessonGrammarLinkRecord = Prisma.LessonGrammarGetPayload<{
  select: typeof LESSON_GRAMMAR_LINK_SELECT;
}>;

/** Link projection used to build the learner study list, ordered by the lesson. */
export const LESSON_GRAMMAR_ITEM_SELECT = {
  displayOrder: true,
  grammarPoint: { select: LEARNER_GRAMMAR_SELECT },
} satisfies Prisma.LessonGrammarSelect;

export type LessonGrammarItemRecord = Prisma.LessonGrammarGetPayload<{
  select: typeof LESSON_GRAMMAR_ITEM_SELECT;
}>;
