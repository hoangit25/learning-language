import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { CoursesRepository } from './courses.repository';
import { CoursesService } from './courses.service';

const languageId = '11111111-1111-4111-8111-111111111111';
const courseId = '66666666-6666-4666-8666-666666666666';

const draftCourse = {
  id: courseId,
  languageId,
  categoryId: null,
  levelId: null,
  title: 'Old title',
  slug: 'existing-course',
  description: 'Description',
  shortDescription: null,
  thumbnailUrl: null,
  status: 'DRAFT',
  isFree: false,
  priceVnd: 199000,
  estimatedHours: null,
  learningObjectives: ['Objective'],
  prerequisites: [],
  publishedAt: null,
  version: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const createInput = {
  languageId,
  title: 'E2E course',
  slug: 'e2e-course',
  description: 'Description',
  isFree: false,
  priceVnd: 199000,
  learningObjectives: ['Objective'],
};

describe('CoursesService', () => {
  const isLanguageActive = jest.fn();
  const isCategoryOfLanguage = jest.fn();
  const isLevelOfLanguage = jest.fn();
  const create = jest.fn();
  const findById = jest.fn();
  const update = jest.fn();
  const findPublishedPage = jest.fn();
  const findPublishedDetail = jest.fn();
  let service: CoursesService;

  const catalogueCard = {
    id: '77777777-7777-4777-8777-777777777777',
    title: 'Published course',
    slug: 'published-course',
  };

  beforeEach(() => {
    isLanguageActive.mockReset().mockResolvedValue(true);
    isCategoryOfLanguage.mockReset().mockResolvedValue(true);
    isLevelOfLanguage.mockReset().mockResolvedValue(true);
    create.mockReset().mockResolvedValue({ ...draftCourse, ...createInput });
    findById.mockReset().mockResolvedValue(draftCourse);
    update.mockReset().mockResolvedValue({ ...draftCourse, title: 'New title' });
    findPublishedPage.mockReset().mockResolvedValue({ items: [catalogueCard], total: 1 });
    findPublishedDetail.mockReset().mockResolvedValue(null);

    service = new CoursesService({
      isLanguageActive,
      isCategoryOfLanguage,
      isLevelOfLanguage,
      create,
      findById,
      update,
      findPublishedPage,
      findPublishedDetail,
    } as unknown as CoursesRepository);
  });

  it('lists published courses with trimmed search and resolved pagination', async () => {
    findPublishedPage.mockResolvedValue({ items: [catalogueCard], total: 12 });

    const result = await service.listPublished({
      page: 3,
      pageSize: 5,
      languageId,
      isFree: true,
      q: '  english  ',
    });

    expect(findPublishedPage).toHaveBeenCalledWith(
      {
        languageId,
        levelId: undefined,
        categoryId: undefined,
        isFree: true,
        search: 'english',
      },
      10,
      5
    );
    expect(result).toEqual({
      items: [catalogueCard],
      pagination: { page: 3, pageSize: 5, total: 12, totalPages: 3 },
    });
  });

  it('treats a blank search as no filter', async () => {
    await service.listPublished({ page: 1, pageSize: 20, q: '   ' });

    expect(findPublishedPage).toHaveBeenCalledWith(
      {
        languageId: undefined,
        levelId: undefined,
        categoryId: undefined,
        isFree: undefined,
        search: undefined,
      },
      0,
      20
    );
  });

  it('creates a course with defaults for optional fields', async () => {
    await service.create(createInput, 'user-1');

    expect(create).toHaveBeenCalledWith({
      languageId,
      categoryId: null,
      levelId: null,
      authorId: 'user-1',
      title: 'E2E course',
      slug: 'e2e-course',
      description: 'Description',
      shortDescription: null,
      thumbnailUrl: null,
      isFree: false,
      priceVnd: 199000,
      estimatedHours: null,
      learningObjectives: ['Objective'],
      prerequisites: [],
    });
  });

  it('validates the language, category and level references', async () => {
    isLanguageActive.mockResolvedValue(false);
    let error = await service.create(createInput, 'user-1').catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect((error as AppException).details?.[0]?.field).toBe('languageId');
    expect(create).not.toHaveBeenCalled();

    isLanguageActive.mockResolvedValue(true);
    isCategoryOfLanguage.mockResolvedValue(false);
    error = await service
      .create({ ...createInput, categoryId: '99999999-9999-4999-8999-999999999999' }, 'user-1')
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).details?.[0]?.field).toBe('categoryId');

    isCategoryOfLanguage.mockResolvedValue(true);
    isLevelOfLanguage.mockResolvedValue(false);
    error = await service
      .create({ ...createInput, levelId: '88888888-8888-4888-8888-888888888888' }, 'user-1')
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).details?.[0]?.field).toBe('levelId');
  });

  it('enforces the price rules', async () => {
    let error = await service
      .create({ ...createInput, isFree: true, priceVnd: 10000 }, 'user-1')
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).details?.[0]?.field).toBe('priceVnd');
    expect((error as AppException).details?.[0]?.message).toContain('miễn phí');

    error = await service
      .create({ ...createInput, isFree: false, priceVnd: 0 }, 'user-1')
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).details?.[0]?.field).toBe('priceVnd');
    expect((error as AppException).details?.[0]?.message).toContain('trả phí');
  });

  it('updates only DRAFT courses', async () => {
    await expect(service.update(courseId, { title: 'New title' })).resolves.toEqual(
      expect.objectContaining({ title: 'New title' })
    );
    expect(update).toHaveBeenCalledWith(courseId, { title: 'New title' });

    findById.mockResolvedValue({ ...draftCourse, status: 'PUBLISHED' });
    const error = await service
      .update(courseId, { title: 'Nope' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('rejects an unknown course', async () => {
    findById.mockResolvedValue(null);

    const error = await service
      .update(courseId, { title: 'Nope' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });

  it('validates merged pricing and clears nullable references', async () => {
    const error = await service
      .update(courseId, { isFree: true })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect((error as AppException).details?.[0]?.field).toBe('priceVnd');

    await service.update(courseId, { categoryId: null, levelId: null });

    const data = update.mock.calls[0][1] as {
      category?: unknown;
      level?: unknown;
    };

    expect(data.category).toEqual({ disconnect: true });
    expect(data.level).toEqual({ disconnect: true });
  });

  it('returns the published detail with curriculum totals', async () => {
    findPublishedDetail.mockResolvedValue({
      id: courseId,
      title: 'Published course',
      slug: 'published-course',
      description: 'Description',
      shortDescription: null,
      thumbnailUrl: null,
      isFree: true,
      priceVnd: 0,
      estimatedHours: 10,
      learningObjectives: ['Objective'],
      prerequisites: [],
      publishedAt: new Date('2026-12-20T09:00:00.000Z'),
      version: 2,
      language: { id: languageId, code: 'en', name: 'English', nativeName: 'English' },
      category: null,
      level: null,
      modules: [
        {
          id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          title: 'Module one',
          description: null,
          displayOrder: 1,
          lessons: [
            {
              id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
              title: 'Lesson one',
              slug: 'lesson-one',
              summary: null,
              estimatedMinutes: 15,
              displayOrder: 1,
              version: 1,
            },
            {
              id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
              title: 'Lesson two',
              slug: 'lesson-two',
              summary: null,
              estimatedMinutes: 25,
              displayOrder: 2,
              version: 1,
            },
          ],
        },
        {
          id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
          title: 'Module two',
          description: 'Second module',
          displayOrder: 2,
          lessons: [
            {
              id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
              title: 'Lesson three',
              slug: 'lesson-three',
              summary: null,
              estimatedMinutes: 10,
              displayOrder: 1,
              version: 3,
            },
          ],
        },
      ],
    });

    const detail = await service.getPublishedDetail(courseId);

    expect(findPublishedDetail).toHaveBeenCalledWith(courseId);
    expect(detail).toEqual(
      expect.objectContaining({
        id: courseId,
        title: 'Published course',
        version: 2,
      })
    );
    expect(detail).not.toHaveProperty('authorId');
    expect(detail.curriculum).toEqual({
      moduleCount: 2,
      lessonCount: 3,
      totalEstimatedMinutes: 50,
      modules: expect.any(Array),
    });
    expect(detail.curriculum.modules).toHaveLength(2);
  });

  it('hides unpublished and unknown courses behind the same 404', async () => {
    findPublishedDetail.mockResolvedValue(null);

    const error = await service.getPublishedDetail(courseId).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    expect((error as AppException).status).toBe(404);
  });
});
