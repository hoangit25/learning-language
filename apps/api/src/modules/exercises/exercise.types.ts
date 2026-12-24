import { Prisma } from '@prisma/client';

/** Staff projection of an exercise (P3-09). `correctAnswer` must never reach learners before submission. */
export const EXERCISE_SELECT = {
  id: true,
  lessonId: true,
  type: true,
  prompt: true,
  options: true,
  correctAnswer: true,
  explanation: true,
  points: true,
  displayOrder: true,
  isPublished: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ExerciseSelect;

export type ExerciseRecord = Prisma.ExerciseGetPayload<{ select: typeof EXERCISE_SELECT }>;
