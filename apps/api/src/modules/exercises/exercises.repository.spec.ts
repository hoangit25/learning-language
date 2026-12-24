import { Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';

import { ExercisesRepository } from './exercises.repository';

interface PrismaMock {
  lesson: { findUnique: jest.Mock };
  exercise: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
}

const exercise = {
  id: 'exercise-1',
  lessonId: 'lesson-1',
  type: 'TRUE_FALSE',
  correctAnswer: { value: true },
};

const createData = {
  lessonId: 'lesson-1',
  type: 'TRUE_FALSE' as const,
  prompt: 'The sky is blue',
  options: null,
  correctAnswer: { value: true },
  explanation: null,
  points: 1,
  displayOrder: 0,
};

describe('ExercisesRepository', () => {
  let prisma: PrismaMock;
  let repository: ExercisesRepository;

  beforeEach(() => {
    prisma = {
      lesson: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'lesson-1',
          module: { course: { status: 'DRAFT' } },
        }),
      },
      exercise: {
        findUnique: jest.fn().mockResolvedValue({
          ...exercise,
          lesson: { module: { course: { status: 'DRAFT' } } },
        }),
        create: jest.fn().mockResolvedValue(exercise),
        update: jest.fn().mockResolvedValue(exercise),
      },
    };
    repository = new ExercisesRepository(prisma as unknown as PrismaService);
  });

  it('reads a lesson with its course status', async () => {
    await expect(repository.findLessonWithCourseStatus('lesson-1')).resolves.toEqual({
      id: 'lesson-1',
      courseStatus: 'DRAFT',
    });
  });

  it('splits an exercise from its course status', async () => {
    const result = await repository.findExerciseWithCourseStatus('exercise-1');

    expect(result).toEqual({ exercise, courseStatus: 'DRAFT' });
  });

  it('returns a null course status for an exercise without a lesson', async () => {
    prisma.exercise.findUnique.mockResolvedValue({ ...exercise, lesson: null });

    await expect(repository.findExerciseWithCourseStatus('exercise-1')).resolves.toEqual({
      exercise,
      courseStatus: null,
    });
  });

  it('creates and updates exercises with the staff projection', async () => {
    await expect(repository.create(createData)).resolves.toEqual(exercise);
    expect(prisma.exercise.create).toHaveBeenCalledWith({
      data: { ...createData, options: Prisma.DbNull },
      select: expect.objectContaining({ id: true, correctAnswer: true }),
    });

    await expect(repository.update('exercise-1', { points: 2 })).resolves.toEqual(exercise);
    expect(prisma.exercise.update).toHaveBeenCalledWith({
      where: { id: 'exercise-1' },
      data: { points: 2 },
      select: expect.objectContaining({ id: true }),
    });
  });
});
