import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import type { EnrollmentsService } from '../enrollments/enrollments.service';
import type { GrammarRepository } from '../grammar/grammar.repository';
import type { VocabularyRepository } from '../vocabulary/vocabulary.repository';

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
  const findActiveForLesson = jest.fn();
  const findActiveGrammarForLesson = jest.fn();
  const requireLessonAccess = jest.fn();
  const markLessonAccessed = jest.fn();
  let service: LessonsService;

  beforeEach(() => {
    findPublishedLessonContext.mockReset().mockResolvedValue(context());
    findSnapshot.mockReset().mockResolvedValue(null);
    findActiveForLesson.mockReset().mockResolvedValue([]);
    findActiveGrammarForLesson.mockReset().mockResolvedValue([]);
    requireLessonAccess
      .mockReset()
      .mockResolvedValue({ enrollmentId: 'enrollment-1', access: 'full' });
    markLessonAccessed.mockReset().mockResolvedValue(undefined);

    service = new LessonsService(
      { findPublishedLessonContext, findSnapshot } as unknown as LessonsRepository,
      { requireLessonAccess, markLessonAccessed } as unknown as EnrollmentsService,
      { findActiveForLesson } as unknown as VocabularyRepository,
      { findActiveGrammarForLesson } as unknown as GrammarRepository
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

  it('serves the vocabulary study list with the lesson order and the granted access', async () => {
    findActiveForLesson.mockResolvedValue([
      {
        displayOrder: 0,
        vocabulary: {
          id: 'vocabulary-1',
          term: 'hello',
          reading: 'həˈləʊ',
          partOfSpeech: 'interjection',
          definition: 'A greeting',
          examples: ['Hello there!'],
          difficulty: 1,
          tags: ['greeting'],
          translations: [{ languageCode: 'vi', translation: 'xin chào', notes: null }],
        },
      },
      {
        displayOrder: 2,
        vocabulary: {
          id: 'vocabulary-2',
          term: 'bye',
          reading: null,
          partOfSpeech: null,
          definition: 'A farewell',
          examples: [],
          difficulty: 2,
          tags: [],
          translations: [],
        },
      },
    ]);

    const result = await service.listVocabularyForLearner(lessonId, userId);

    expect(findActiveForLesson).toHaveBeenCalledWith(lessonId);
    expect(requireLessonAccess).toHaveBeenCalledWith(
      userId,
      expect.objectContaining({ id: courseId, isFree: true })
    );
    expect(markLessonAccessed).toHaveBeenCalledWith('enrollment-1');
    expect(result.count).toBe(2);
    expect(result.access).toBe('full');
    expect(result.lesson).toEqual({
      id: lessonId,
      title: 'Lesson one',
      slug: 'lesson-one',
      version: 3,
    });
    expect(result.course).toEqual(
      expect.objectContaining({ id: courseId, status: 'PUBLISHED', slug: 'english-essentials' })
    );
    expect(result.items.map((item) => [item.displayOrder, item.term])).toEqual([
      [0, 'hello'],
      [2, 'bye'],
    ]);
    expect(result.items[0]?.translations).toEqual([
      { languageCode: 'vi', translation: 'xin chào', notes: null },
    ]);
  });

  it('keeps the vocabulary list behind the same 404 and 403 gates as the lesson body', async () => {
    findPublishedLessonContext.mockResolvedValue(context({ isPublished: false }));

    let error = await service
      .listVocabularyForLearner(lessonId, userId)
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    expect(findActiveForLesson).not.toHaveBeenCalled();

    findPublishedLessonContext.mockResolvedValue(context());
    requireLessonAccess.mockRejectedValue(
      new AppException(ERROR_CODES.PERMISSION_DENIED, 'Khóa học trả phí cần thanh toán')
    );

    error = await service
      .listVocabularyForLearner(lessonId, userId)
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.PERMISSION_DENIED);
    expect(findActiveForLesson).not.toHaveBeenCalled();
    expect(markLessonAccessed).not.toHaveBeenCalled();
  });

  it('serves the grammar study list with the lesson order and the granted access', async () => {
    findActiveGrammarForLesson.mockResolvedValue([
      {
        displayOrder: 0,
        grammarPoint: {
          id: 'grammar-1',
          title: 'Present simple',
          explanation: 'Thì hiện tại đơn',
          structure: 'S + V(s/es)',
          examples: ['She works'],
          exceptions: null,
        },
      },
      {
        displayOrder: 3,
        grammarPoint: {
          id: 'grammar-2',
          title: 'Articles',
          explanation: 'Mạo từ',
          structure: null,
          examples: [],
          exceptions: 'Không dùng với danh từ không đếm được',
        },
      },
    ]);

    const result = await service.listGrammarForLearner(lessonId, userId);

    expect(findActiveGrammarForLesson).toHaveBeenCalledWith(lessonId);
    expect(requireLessonAccess).toHaveBeenCalledWith(
      userId,
      expect.objectContaining({ id: courseId, isFree: true })
    );
    expect(markLessonAccessed).toHaveBeenCalledWith('enrollment-1');
    expect(result.count).toBe(2);
    expect(result.access).toBe('full');
    expect(result.items.map((item) => [item.displayOrder, item.title])).toEqual([
      [0, 'Present simple'],
      [3, 'Articles'],
    ]);
    expect(result.items[1]?.exceptions).toContain('không đếm được');
  });

  it('keeps the grammar list behind the same 404 gate as the lesson body', async () => {
    findPublishedLessonContext.mockResolvedValue(null);

    const error = await service
      .listGrammarForLearner(lessonId, userId)
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    expect(findActiveGrammarForLesson).not.toHaveBeenCalled();
    expect(markLessonAccessed).not.toHaveBeenCalled();
  });
});
