import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import type { EnrollmentsService } from '../enrollments/enrollments.service';

import { LessonsRepository } from './lessons.repository';
import { LessonsService } from './lessons.service';

const lessonId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const userId = '11111111-1111-4111-8111-111111111111';
const courseId = '66666666-6666-4666-8666-666666666666';
const moduleId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function context(overrides: Record<string, unknown> = {}) {
  return {
    id: lessonId,
    title: 'Lesson one',
    slug: 'lesson-one',
    summary: 'Summary',
    contentBlocks: [{ type: 'paragraph', text: 'Live body' }],
    contentVersion: 1,
    estimatedMinutes: 15,
    displayOrder: 2,
    version: 3,
    isPublished: true,
    module: {
      id: moduleId,
      title: 'Module one',
      isPublished: true,
      course: {
        id: courseId,
        title: 'English essentials',
        slug: 'english-essentials',
        isFree: true,
        status: 'PUBLISHED',
        publishedAt: new Date('2026-12-24T09:00:00.000Z'),
        language: { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', code: 'en', name: 'English' },
      },
    },
    ...overrides,
  };
}

describe('LessonsService lesson player (P4-04)', () => {
  const findPublishedLessonContext = jest.fn();
  const findSnapshot = jest.fn();
  const requireLessonAccess = jest.fn();
  const markLessonAccessed = jest.fn();
  let service: LessonsService;

  beforeEach(() => {
    findPublishedLessonContext.mockReset().mockResolvedValue(context());
    findSnapshot.mockReset().mockResolvedValue(null);
    requireLessonAccess
      .mockReset()
      .mockResolvedValue({ enrollmentId: 'enrollment-1', access: 'full' });
    markLessonAccessed.mockReset().mockResolvedValue(undefined);

    service = new LessonsService(
      { findPublishedLessonContext, findSnapshot } as unknown as LessonsRepository,
      { requireLessonAccess, markLessonAccessed } as unknown as EnrollmentsService
    );
  });

  it('serves the immutable snapshot of the published lesson version', async () => {
    findSnapshot.mockResolvedValue({
      version: 3,
      title: 'Snapshot title',
      summary: 'Snapshot summary',
      contentBlocks: [{ type: 'paragraph', text: 'Snapshot body' }],
      estimatedMinutes: 15,
      publishedAt: new Date('2026-12-24T10:00:00.000Z'),
    });

    const result = await service.getForLearner(lessonId, userId);

    expect(findSnapshot).toHaveBeenCalledWith(lessonId, 3);
    expect(requireLessonAccess).toHaveBeenCalledWith(
      userId,
      expect.objectContaining({ id: courseId, isFree: true })
    );
    expect(markLessonAccessed).toHaveBeenCalledWith('enrollment-1');
    expect(result).toEqual({
      lesson: {
        id: lessonId,
        title: 'Lesson one',
        slug: 'lesson-one',
        summary: 'Summary',
        estimatedMinutes: 15,
        displayOrder: 2,
        contentVersion: 1,
        version: 3,
      },
      content: {
        version: 3,
        source: 'snapshot',
        publishedAt: new Date('2026-12-24T10:00:00.000Z'),
        blocks: [{ type: 'paragraph', text: 'Snapshot body' }],
      },
      course: expect.objectContaining({ id: courseId, status: 'PUBLISHED' }),
      module: { id: moduleId, title: 'Module one' },
      access: 'full',
    });
  });

  it('falls back to the live row when a lesson has no snapshot yet', async () => {
    const result = await service.getForLearner(lessonId, userId);

    expect(result.content).toEqual({
      version: 3,
      source: 'live',
      publishedAt: new Date('2026-12-24T09:00:00.000Z'),
      blocks: [{ type: 'paragraph', text: 'Live body' }],
    });
  });

  it('allows enrolled learners to keep reading an archived course (DEC-024)', async () => {
    findPublishedLessonContext.mockResolvedValue(
      context({
        module: {
          ...context().module,
          course: { ...context().module.course, status: 'ARCHIVED' },
        },
      })
    );

    await expect(service.getForLearner(lessonId, userId)).resolves.toEqual(
      expect.objectContaining({ access: 'full' })
    );
  });

  it('hides unknown, unpublished and non-published courses behind the same 404', async () => {
    findPublishedLessonContext.mockResolvedValue(null);
    let error = await service.getForLearner(lessonId, userId).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    findPublishedLessonContext.mockResolvedValue(context({ isPublished: false }));
    error = await service.getForLearner(lessonId, userId).catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    findPublishedLessonContext.mockResolvedValue(
      context({ module: { ...context().module, isPublished: false } })
    );
    error = await service.getForLearner(lessonId, userId).catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    for (const status of ['DRAFT', 'IN_REVIEW', 'APPROVED'] as const) {
      findPublishedLessonContext.mockResolvedValue(
        context({
          module: { ...context().module, course: { ...context().module.course, status } },
        })
      );
      error = await service.getForLearner(lessonId, userId).catch((thrown: unknown) => thrown);
      expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    }

    expect(requireLessonAccess).not.toHaveBeenCalled();
    expect(markLessonAccessed).not.toHaveBeenCalled();
  });

  it('propagates the enrollment refusal without reading content or stamping access', async () => {
    requireLessonAccess.mockRejectedValue(
      new AppException(ERROR_CODES.PERMISSION_DENIED, 'Bạn cần ghi danh khóa học để mở bài học')
    );

    const error = await service.getForLearner(lessonId, userId).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.PERMISSION_DENIED);
    expect(findSnapshot).not.toHaveBeenCalled();
    expect(markLessonAccessed).not.toHaveBeenCalled();
  });
});
