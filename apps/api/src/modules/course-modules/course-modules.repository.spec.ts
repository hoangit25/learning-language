import { PrismaService } from '../../prisma/prisma.service';

import { CourseModulesRepository } from './course-modules.repository';

interface PrismaMock {
  course: { findUnique: jest.Mock };
  courseModule: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
}

const course = { id: 'course-1', status: 'DRAFT' };
const moduleRecord = {
  id: 'module-1',
  courseId: 'course-1',
  title: 'Module 1',
  description: null,
  displayOrder: 1,
  isPublished: false,
};

describe('CourseModulesRepository', () => {
  let prisma: PrismaMock;
  let repository: CourseModulesRepository;

  beforeEach(() => {
    prisma = {
      course: { findUnique: jest.fn().mockResolvedValue(course) },
      courseModule: {
        findUnique: jest.fn().mockResolvedValue({ ...moduleRecord, course }),
        create: jest.fn().mockResolvedValue(moduleRecord),
        update: jest.fn().mockResolvedValue(moduleRecord),
      },
    };
    repository = new CourseModulesRepository(prisma as unknown as PrismaService);
  });

  it('reads the parent course state', async () => {
    await expect(repository.findCourseState('course-1')).resolves.toEqual(course);
    expect(prisma.course.findUnique).toHaveBeenCalledWith({
      where: { id: 'course-1' },
      select: { id: true, status: true },
    });
  });

  it('splits a module from its parent course state', async () => {
    const result = await repository.findWithCourseState('module-1');

    expect(result).toEqual({ module: moduleRecord, course });
    expect(prisma.courseModule.findUnique).toHaveBeenCalledWith({
      where: { id: 'module-1' },
      select: expect.objectContaining({
        id: true,
        course: { select: { id: true, status: true } },
      }),
    });
  });

  it('returns null for an unknown module', async () => {
    prisma.courseModule.findUnique.mockResolvedValue(null);

    await expect(repository.findWithCourseState('module-1')).resolves.toBeNull();
  });

  it('creates and updates modules with the public projection', async () => {
    await expect(
      repository.createModule({
        courseId: 'course-1',
        title: 'Module 1',
        description: null,
        displayOrder: 1,
      })
    ).resolves.toEqual(moduleRecord);

    expect(prisma.courseModule.create).toHaveBeenCalledWith({
      data: {
        courseId: 'course-1',
        title: 'Module 1',
        description: null,
        displayOrder: 1,
      },
      select: expect.objectContaining({ id: true, courseId: true, isPublished: true }),
    });

    await expect(repository.updateModule('module-1', { title: 'Renamed' })).resolves.toEqual(
      moduleRecord
    );
    expect(prisma.courseModule.update).toHaveBeenCalledWith({
      where: { id: 'module-1' },
      data: { title: 'Renamed' },
      select: expect.objectContaining({ id: true }),
    });
  });
});
