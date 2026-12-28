import { Prisma } from '@prisma/client';

/** Public projection of a vocabulary entry with its translations (P3-07). */
export const VOCABULARY_SELECT = {
  id: true,
  languageId: true,
  term: true,
  reading: true,
  partOfSpeech: true,
  definition: true,
  examples: true,
  difficulty: true,
  tags: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  translations: {
    select: {
      id: true,
      languageCode: true,
      translation: true,
      notes: true,
    },
    orderBy: { languageCode: 'asc' },
  },
} satisfies Prisma.VocabularySelect;

export type VocabularyRecord = Prisma.VocabularyGetPayload<{
  select: typeof VOCABULARY_SELECT;
}>;

/** Vocabulary row served to a learner in the lesson study list (P4-05). */
export const LEARNER_VOCABULARY_SELECT = {
  id: true,
  term: true,
  reading: true,
  partOfSpeech: true,
  definition: true,
  examples: true,
  difficulty: true,
  tags: true,
  translations: {
    select: {
      languageCode: true,
      translation: true,
      notes: true,
    },
    orderBy: { languageCode: 'asc' },
  },
} satisfies Prisma.VocabularySelect;

export type LearnerVocabularyRecord = Prisma.VocabularyGetPayload<{
  select: typeof LEARNER_VOCABULARY_SELECT;
}>;

/** Lesson→vocabulary link returned by the admin attach endpoint. */
export const LESSON_VOCABULARY_LINK_SELECT = {
  id: true,
  lessonId: true,
  vocabularyId: true,
  displayOrder: true,
  createdAt: true,
  vocabulary: { select: LEARNER_VOCABULARY_SELECT },
} satisfies Prisma.LessonVocabularySelect;

export type LessonVocabularyLinkRecord = Prisma.LessonVocabularyGetPayload<{
  select: typeof LESSON_VOCABULARY_LINK_SELECT;
}>;

/** Link projection used to build the learner study list, ordered by the lesson. */
export const LESSON_VOCABULARY_ITEM_SELECT = {
  displayOrder: true,
  vocabulary: { select: LEARNER_VOCABULARY_SELECT },
} satisfies Prisma.LessonVocabularySelect;

export type LessonVocabularyItemRecord = Prisma.LessonVocabularyGetPayload<{
  select: typeof LESSON_VOCABULARY_ITEM_SELECT;
}>;
