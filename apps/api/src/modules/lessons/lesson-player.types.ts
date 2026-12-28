import type { CourseStatus, Prisma } from '@prisma/client';

import type { CourseAccess } from '../enrollments/enrollment.types';
import type { LearnerGrammarRecord } from '../grammar/grammar.types';
import type { LearnerVocabularyRecord } from '../vocabulary/vocabulary.types';

export type { CourseAccess };

/** Published lesson context used to build the player payload (P4-04). */
export const PUBLISHED_LESSON_CONTEXT_SELECT = {
  id: true,
  title: true,
  slug: true,
  summary: true,
  contentBlocks: true,
  contentVersion: true,
  estimatedMinutes: true,
  displayOrder: true,
  version: true,
  isPublished: true,
  module: {
    select: {
      id: true,
      title: true,
      isPublished: true,
      course: {
        select: {
          id: true,
          title: true,
          slug: true,
          isFree: true,
          status: true,
          publishedAt: true,
          language: { select: { id: true, code: true, name: true } },
        },
      },
    },
  },
} satisfies Prisma.LessonSelect;

export type PublishedLessonContextRecord = Prisma.LessonGetPayload<{
  select: typeof PUBLISHED_LESSON_CONTEXT_SELECT;
}>;

/** Immutable snapshot used for learner content (DEC-028). */
export const LESSON_SNAPSHOT_SELECT = {
  version: true,
  title: true,
  summary: true,
  contentBlocks: true,
  estimatedMinutes: true,
  publishedAt: true,
} satisfies Prisma.LessonVersionSelect;

export type LessonSnapshotRecord = Prisma.LessonVersionGetPayload<{
  select: typeof LESSON_SNAPSHOT_SELECT;
}>;

export interface LessonPlayer {
  lesson: {
    id: string;
    title: string;
    slug: string;
    summary: string | null;
    estimatedMinutes: number;
    displayOrder: number;
    contentVersion: number;
    version: number;
  };
  content: {
    version: number;
    source: 'snapshot' | 'live';
    publishedAt: Date | null;
    blocks: Prisma.JsonValue;
  };
  course: {
    id: string;
    title: string;
    slug: string;
    isFree: boolean;
    status: CourseStatus;
    language: { id: string; code: string; name: string };
  };
  module: { id: string; title: string };
  access: CourseAccess;
}

/** One vocabulary entry of the lesson study list (P4-05). */
export interface LearnerVocabularyItem extends LearnerVocabularyRecord {
  displayOrder: number;
}

/**
 * Vocabulary study list of a published lesson (P4-05). It carries the same course/module context and
 * access value as the lesson body so the client can render both from one shape.
 */
export interface LessonVocabularyList {
  lesson: { id: string; title: string; slug: string; version: number };
  course: {
    id: string;
    title: string;
    slug: string;
    status: CourseStatus;
    language: { id: string; code: string; name: string };
  };
  module: { id: string; title: string };
  access: CourseAccess;
  count: number;
  items: LearnerVocabularyItem[];
}

/** One grammar point of the lesson study list (P4-06). */
export interface LearnerGrammarItem extends LearnerGrammarRecord {
  displayOrder: number;
}

/** Grammar study list of a published lesson (P4-06); same context shape as the vocabulary list. */
export interface LessonGrammarList {
  lesson: { id: string; title: string; slug: string; version: number };
  course: {
    id: string;
    title: string;
    slug: string;
    status: CourseStatus;
    language: { id: string; code: string; name: string };
  };
  module: { id: string; title: string };
  access: CourseAccess;
  count: number;
  items: LearnerGrammarItem[];
}
