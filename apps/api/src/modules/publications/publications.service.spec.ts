import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { PublicationsRepository } from './publications.repository';
import { PublicationsService } from './publications.service';

const lesson = {
  id: 'lesson-1',
  version: 1,
  title: 'Lesson',
  summary: null,
  contentBlocks: [],
  estimatedMinutes: 10,
};

const course = {
  id: 'course-1',
  status: 'PUBLISHED',
  version: 1,
  publishedAt: new Date('2026-12-23T10:00:00.000Z'),
};

describe('PublicationsService', () => {
  const findCourseForPublish = jest.fn();
  const publish = jest.fn();
  const courseExists = jest.fn();
  const lessonExists = jest.fn();
  const listPublications = jest.fn();
  const listLessonVersions = jest.fn();
  let service: PublicationsService;

  beforeEach(() => {
    findCourseForPublish.mockReset().mockResolvedValue({
      id: 'course-1',
      status: 'APPROVED',
      version: 1,
      publishedAt: null,
      modules: [{ lessons: [lesson] }],
    });
    publish.mockReset().mockResolvedValue(course);
    courseExists.mockReset().mockResolvedValue(true);
    lessonExists.mockReset().mockResolvedValue(true);
    listPublications.mockReset().mockResolvedValue({ items: [], total: 0 });
    listLessonVersions.mockReset().mockResolvedValue({ items: [], total: 0 });

    service = new PublicationsService({
      findCourseForPublish,
      publish,
      courseExists,
      lessonExists,
      listPublications,
      listLessonVersions,
    } as unknown as PublicationsRepository);
  });

  it('publishes with the current version and flattened lessons', async () => {
    await service.publish('course-1', 'admin-1');

    expect(publish).toHaveBeenCalledWith('course-1', 'admin-1', 1, [lesson], expect.any(Date));
  });

  it('increments the version when a previous publication exists', async () => {
    findCourseForPublish.mockResolvedValue({
      id: 'course-1',
      status: 'APPROVED',
      version: 3,
      publishedAt: new Date('2026-12-01T00:00:00.000Z'),
      modules: [{ lessons: [lesson] }],
    });

    await service.publish('course-1', 'admin-1');

    expect(publish).toHaveBeenCalledWith('course-1', 'admin-1', 4, [lesson], expect.any(Date));
  });

  it('rejects unknown and non-APPROVED courses', async () => {
    findCourseForPublish.mockResolvedValue(null);
    let error = await service.publish('course-1', 'admin-1').catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    findCourseForPublish.mockResolvedValue({
      id: 'course-1',
      status: 'DRAFT',
      version: 1,
      publishedAt: null,
      modules: [],
    });
    error = await service.publish('course-1', 'admin-1').catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect(publish).not.toHaveBeenCalled();
  });

  it('maps a lost race to RESOURCE_CONFLICT', async () => {
    publish.mockResolvedValue(null);

    const error = await service.publish('course-1', 'admin-1').catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });

  it('lists publications and lesson versions with pagination defaults', async () => {
    await expect(service.listPublications('course-1', {})).resolves.toEqual({
      items: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    });
    await expect(service.listLessonVersions('lesson-1', { page: 2, pageSize: 5 })).resolves.toEqual(
      {
        items: [],
        pagination: { page: 2, pageSize: 5, total: 0, totalPages: 0 },
      }
    );

    expect(listPublications).toHaveBeenCalledWith('course-1', 0, 20);
    expect(listLessonVersions).toHaveBeenCalledWith('lesson-1', 5, 5);
  });

  it('rejects lists for unknown courses or lessons', async () => {
    courseExists.mockResolvedValue(false);
    lessonExists.mockResolvedValue(false);

    const courseError = await service
      .listPublications('course-1', {})
      .catch((thrown: unknown) => thrown);
    expect((courseError as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    const lessonError = await service
      .listLessonVersions('lesson-1', {})
      .catch((thrown: unknown) => thrown);
    expect((lessonError as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });
});
