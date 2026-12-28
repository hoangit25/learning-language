import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import type { EnrollmentsService } from '../enrollments/enrollments.service';
import type { GrammarRepository } from '../grammar/grammar.repository';
import type { VocabularyRepository } from '../vocabulary/vocabulary.repository';

import { LessonsRepository } from './lessons.repository';
import { LessonsService } from './lessons.service';

const lessonRecord = {
  id: 'lesson-1',
  moduleId: 'module-1',
  title: 'Lesson 1',
  slug: 'lesson-1',
  summary: null,
  contentBlocks: [],
  contentVersion: 1,
  estimatedMinutes: 10,
  displayOrder: 1,
  isPublished: false,
  version: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const createInput = {
  title: 'Lesson 1',
  slug: 'lesson-1',
  contentBlocks: [{ type: 'paragraph', text: 'Hello' }],
};

describe('LessonsService', () => {
  const findModuleWithCourse = jest.fn();
  const findLessonWithCourse = jest.fn();
  const createLesson = jest.fn();
  const updateLesson = jest.fn();
  let service: LessonsService;

  beforeEach(() => {
    findModuleWithCourse
      .mockReset()
      .mockResolvedValue({ id: 'module-1', course: { id: 'course-1', status: 'DRAFT' } });
    findLessonWithCourse
      .mockReset()
      .mockResolvedValue({ lesson: lessonRecord, courseStatus: 'DRAFT' });
    createLesson.mockReset().mockResolvedValue(lessonRecord);
    updateLesson.mockReset().mockResolvedValue(lessonRecord);

    service = new LessonsService(
      {
        findModuleWithCourse,
        findLessonWithCourse,
        createLesson,
        updateLesson,
      } as unknown as LessonsRepository,
      {
        requireLessonAccess: jest.fn(),
        markLessonAccessed: jest.fn(),
      } as unknown as EnrollmentsService,
      {} as unknown as VocabularyRepository,
      {} as unknown as GrammarRepository
    );
  });

  it('creates a lesson with validated blocks and defaults', async () => {
    await service.create('module-1', createInput);

    expect(createLesson).toHaveBeenCalledWith({
      moduleId: 'module-1',
      title: 'Lesson 1',
      slug: 'lesson-1',
      summary: null,
      contentBlocks: [{ type: 'paragraph', text: 'Hello' }],
      estimatedMinutes: 0,
      displayOrder: 0,
    });
  });

  it('rejects unknown modules and non-DRAFT courses', async () => {
    findModuleWithCourse.mockResolvedValue(null);
    let error = await service.create('module-1', createInput).catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    findModuleWithCourse.mockResolvedValue({
      id: 'module-1',
      course: { id: 'course-1', status: 'PUBLISHED' },
    });
    error = await service.create('module-1', createInput).catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect(createLesson).not.toHaveBeenCalled();
  });

  it('returns block-level validation details', async () => {
    const error = await service
      .create('module-1', {
        ...createInput,
        contentBlocks: [{ type: 'video', url: 'https://example.com/v.mp4' }],
      })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect((error as AppException).details?.[0]?.field).toBe('contentBlocks[0].type');
    expect(createLesson).not.toHaveBeenCalled();
  });

  it('updates a lesson while the course is DRAFT', async () => {
    await service.update('lesson-1', {
      title: 'Renamed',
      contentBlocks: [{ type: 'heading', text: 'New heading' }],
    });

    expect(updateLesson).toHaveBeenCalledWith('lesson-1', {
      title: 'Renamed',
      contentBlocks: [{ type: 'heading', text: 'New heading' }],
    });
  });

  it('rejects unknown lessons and non-DRAFT courses on update', async () => {
    findLessonWithCourse.mockResolvedValue(null);
    let error = await service
      .update('lesson-1', { title: 'Renamed' })
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    findLessonWithCourse.mockResolvedValue({ lesson: lessonRecord, courseStatus: 'ARCHIVED' });
    error = await service
      .update('lesson-1', { title: 'Renamed' })
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect(updateLesson).not.toHaveBeenCalled();
  });
});
