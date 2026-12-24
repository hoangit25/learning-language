import { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { ExercisesRepository } from './exercises.repository';
import { ExercisesService } from './exercises.service';

const exercise = {
  id: 'exercise-1',
  lessonId: 'lesson-1',
  type: 'TRUE_FALSE',
  prompt: 'The sky is blue',
  options: null,
  correctAnswer: { value: true },
  explanation: null,
  points: 1,
  displayOrder: 0,
  isPublished: false,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('ExercisesService', () => {
  const findLessonWithCourseStatus = jest.fn();
  const findExerciseWithCourseStatus = jest.fn();
  const create = jest.fn();
  const update = jest.fn();
  let service: ExercisesService;

  beforeEach(() => {
    findLessonWithCourseStatus
      .mockReset()
      .mockResolvedValue({ id: 'lesson-1', courseStatus: 'DRAFT' });
    findExerciseWithCourseStatus.mockReset().mockResolvedValue({ exercise, courseStatus: 'DRAFT' });
    create.mockReset().mockResolvedValue(exercise);
    update.mockReset().mockResolvedValue(exercise);

    service = new ExercisesService({
      findLessonWithCourseStatus,
      findExerciseWithCourseStatus,
      create,
      update,
    } as unknown as ExercisesRepository);
  });

  it('creates an exercise with defaults and validated content', async () => {
    await service.create('lesson-1', {
      type: 'TRUE_FALSE',
      prompt: 'The sky is blue',
      correctAnswer: { value: true },
    });

    expect(create).toHaveBeenCalledWith({
      lessonId: 'lesson-1',
      type: 'TRUE_FALSE',
      prompt: 'The sky is blue',
      options: null,
      correctAnswer: { value: true },
      explanation: null,
      points: 1,
      displayOrder: 0,
    });
  });

  it('rejects unknown lessons and non-DRAFT courses', async () => {
    findLessonWithCourseStatus.mockResolvedValue(null);
    let error = await service
      .create('lesson-1', { type: 'TRUE_FALSE', prompt: 'x', correctAnswer: { value: true } })
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    findLessonWithCourseStatus.mockResolvedValue({ id: 'lesson-1', courseStatus: 'PUBLISHED' });
    error = await service
      .create('lesson-1', { type: 'TRUE_FALSE', prompt: 'x', correctAnswer: { value: true } })
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect(create).not.toHaveBeenCalled();
  });

  it('returns field-level content errors', async () => {
    const error = await service
      .create('lesson-1', {
        type: 'MULTIPLE_CHOICE',
        prompt: 'Pick one',
        options: [
          { id: 'a', text: 'One' },
          { id: 'b', text: 'Two' },
        ],
        correctAnswer: { optionId: 'z' },
      })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect((error as AppException).details?.[0]?.field).toBe('correctAnswer.optionId');
    expect(create).not.toHaveBeenCalled();
  });

  it('validates the merged content on update', async () => {
    findExerciseWithCourseStatus.mockResolvedValue({
      exercise: {
        ...exercise,
        type: 'MULTIPLE_CHOICE',
        options: [
          { id: 'a', text: 'One' },
          { id: 'b', text: 'Two' },
        ],
        correctAnswer: { optionId: 'a' },
      },
      courseStatus: 'DRAFT',
    });

    // Switching to TRUE_FALSE while keeping the multiple-choice option set is inconsistent.
    const error = await service
      .update('exercise-1', { type: 'TRUE_FALSE' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect((error as AppException).details?.map((detail) => detail.field)).toEqual(
      expect.arrayContaining(['options', 'correctAnswer.value'])
    );
    expect(update).not.toHaveBeenCalled();
  });

  it('updates fields and normalised content for DRAFT courses', async () => {
    await service.update('exercise-1', {
      prompt: 'Updated prompt',
      points: 5,
      correctAnswer: { value: false },
    });

    expect(update).toHaveBeenCalledWith('exercise-1', {
      options: Prisma.DbNull,
      correctAnswer: { value: false },
      prompt: 'Updated prompt',
      points: 5,
    });
  });

  it('rejects unknown exercises and non-DRAFT courses on update', async () => {
    findExerciseWithCourseStatus.mockResolvedValue(null);
    let error = await service
      .update('exercise-1', { points: 2 })
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    findExerciseWithCourseStatus.mockResolvedValue({ exercise, courseStatus: 'ARCHIVED' });
    error = await service.update('exercise-1', { points: 2 }).catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect(update).not.toHaveBeenCalled();
  });
});
