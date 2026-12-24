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
