import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { CourseModulesRepository } from './course-modules.repository';
import { CourseModulesService } from './course-modules.service';

const moduleRecord = {
  id: 'module-1',
  courseId: 'course-1',
  title: 'Module 1',
  description: null,
  displayOrder: 1,
  isPublished: false,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('CourseModulesService', () => {
  const findCourseState = jest.fn();
  const findWithCourseState = jest.fn();
  const createModule = jest.fn();
  const updateModule = jest.fn();
  let service: CourseModulesService;

  beforeEach(() => {
    findCourseState.mockReset().mockResolvedValue({ id: 'course-1', status: 'DRAFT' });
    findWithCourseState.mockReset().mockResolvedValue({
      module: moduleRecord,
      course: { id: 'course-1', status: 'DRAFT' },
    });
    createModule.mockReset().mockResolvedValue(moduleRecord);
    updateModule.mockReset().mockResolvedValue(moduleRecord);

    service = new CourseModulesService({
      findCourseState,
      findWithCourseState,
      createModule,
      updateModule,
    } as unknown as CourseModulesRepository);
  });

  it('creates a module with defaults inside a DRAFT course', async () => {
    await service.create('course-1', { title: 'Module 1' });

    expect(createModule).toHaveBeenCalledWith({
      courseId: 'course-1',
      title: 'Module 1',
      description: null,
      displayOrder: 0,
    });
  });

  it('rejects unknown courses and non-DRAFT courses', async () => {
    findCourseState.mockResolvedValue(null);
    let error = await service
      .create('course-1', { title: 'Module 1' })
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    findCourseState.mockResolvedValue({ id: 'course-1', status: 'PUBLISHED' });
    error = await service
      .create('course-1', { title: 'Module 1' })
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect(createModule).not.toHaveBeenCalled();
  });

  it('updates a module only while the course is DRAFT', async () => {
    await service.update('module-1', { title: 'Renamed', displayOrder: 2 });

    expect(updateModule).toHaveBeenCalledWith('module-1', {
      title: 'Renamed',
      displayOrder: 2,
    });

    findWithCourseState.mockResolvedValue({
      module: moduleRecord,
      course: { id: 'course-1', status: 'ARCHIVED' },
    });

    const error = await service
      .update('module-1', { title: 'Nope' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect(updateModule).toHaveBeenCalledTimes(1);
  });

  it('rejects an unknown module', async () => {
    findWithCourseState.mockResolvedValue(null);

    const error = await service
      .update('module-1', { title: 'Nope' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });
});
