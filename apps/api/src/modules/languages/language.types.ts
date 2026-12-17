import { Prisma } from '@prisma/client';

/** Public projection of a language (P3-01); catalogue rows carry no sensitive fields. */
export const LANGUAGE_SELECT = {
  id: true,
  code: true,
  name: true,
  nativeName: true,
  displayOrder: true,
  isActive: true,
} satisfies Prisma.LanguageSelect;

export type PublicLanguage = Prisma.LanguageGetPayload<{ select: typeof LANGUAGE_SELECT }>;
