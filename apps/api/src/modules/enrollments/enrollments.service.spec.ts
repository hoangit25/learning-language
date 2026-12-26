import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { EnrollmentsRepository } from './enrollments.repository';
import { EnrollmentsService } from './enrollments.service';

const userId = '11111111-1111-4111-8111-111111111111';
const courseId = '66666666-6666-4666-8666-666666666666';

const enrollment = {
  id: '99999999-9999-4999-8999-999999999999',
  status: 'ACTIVE',
  enrolledAt: new Date('2026-12-25T09:00:00.000Z'),
  lastAccessedAt: null,
  completedAt: null,
  course: {
    id: courseId,
    title: 'English essentials',
    slug: 'english-essentials',
    thumbnailUrl: null,
    isFree: true,
    priceVnd: 0,
    estimatedHours: 12,
    language: { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', code: 'en', name: 'English' },
    level: null,
  },
};

describe('EnrollmentsService', () => {
  const findCourseTarget = jest.fn();
  const create = jest.fn();
  const listForUser = jest.fn();
  const findForUser = jest.fn();
  const markAccessed = jest.fn();
  let service: EnrollmentsService;

  beforeEach(() => {
    findCourseTarget
      .mockReset()
      .mockResolvedValue({ id: courseId, status: 'PUBLISHED', isFree: true });
    create.mockReset().mockResolvedValue({ enrollment, created: true });
    listForUser.mockReset().mockResolvedValue({ items: [enrollment], total: 1 });
    findForUser.mockReset().mockResolvedValue({ id: 'enrollment-1', status: 'ACTIVE' });
    markAccessed.mockReset().mockResolvedValue(undefined);

    service = new EnrollmentsService({
      findCourseTarget,
      create,
      listForUser,
      findForUser,
      markAccessed,
    } as unknown as EnrollmentsRepository);
  });

  it('enrolls in a free course with full access', async () => {
    await expect(service.enroll(userId, courseId)).resolves.toEqual({
      enrollment,
      access: 'full',
      created: true,
    });
    expect(create).toHaveBeenCalledWith(userId, courseId);
  });

  it('enrolls in a paid course but reports payment_required access', async () => {
    findCourseTarget.mockResolvedValue({ id: courseId, status: 'PUBLISHED', isFree: false });

    await expect(service.enroll(userId, courseId)).resolves.toEqual(
      expect.objectContaining({ access: 'payment_required', created: true })
    );
  });

  it('reports created=false for a repeat enrollment', async () => {
    create.mockResolvedValue({ enrollment, created: false });

    await expect(service.enroll(userId, courseId)).resolves.toEqual(
      expect.objectContaining({ created: false, access: 'full' })
    );
  });

  it('refuses archived courses with 409 and hides other outer statuses behind 404', async () => {
    findCourseTarget.mockResolvedValue({ id: courseId, status: 'ARCHIVED', isFree: true });
    let error = await service.enroll(userId, courseId).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect((error as AppException).status).toBe(409);
    expect(create).not.toHaveBeenCalled();

    for (const status of ['DRAFT', 'IN_REVIEW', 'APPROVED'] as const) {
      findCourseTarget.mockResolvedValue({ id: courseId, status, isFree: true });
      error = await service.enroll(userId, courseId).catch((thrown: unknown) => thrown);

      expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    }

    findCourseTarget.mockResolvedValue(null);
    error = await service.enroll(userId, courseId).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    expect(create).not.toHaveBeenCalled();
  });

  it('lists the caller enrollments with access and pagination', async () => {
    const result = await service.listMine(userId, { page: 2, pageSize: 1 });

    expect(listForUser).toHaveBeenCalledWith(userId, 1, 1);
    expect(result).toEqual({
      items: [expect.objectContaining({ id: enrollment.id, access: 'full' })],
      pagination: { page: 2, pageSize: 1, total: 1, totalPages: 1 },
    });

    listForUser.mockResolvedValue({
      items: [{ ...enrollment, course: { ...enrollment.course, isFree: false } }],
      total: 3,
    });

    const paid = await service.listMine(userId, { page: 1, pageSize: 20 });

    expect(paid.items[0].access).toBe('payment_required');
    expect(paid.pagination).toEqual({ page: 1, pageSize: 20, total: 3, totalPages: 1 });
  });

  it('grant lesson access only with a live enrollment in a free course', async () => {
    await expect(
      service.requireLessonAccess(userId, { id: courseId, isFree: true })
    ).resolves.toEqual({ enrollmentId: 'enrollment-1', access: 'full' });
    expect(findForUser).toHaveBeenCalledWith(userId, courseId);

    await service.markLessonAccessed('enrollment-1');
    expect(markAccessed).toHaveBeenCalledWith('enrollment-1', expect.any(Date));
  });

  it('refuses lesson access without an enrollment or after cancellation', async () => {
    findForUser.mockResolvedValue(null);
    let error = await service
      .requireLessonAccess(userId, { id: courseId, isFree: true })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.PERMISSION_DENIED);

    findForUser.mockResolvedValue({ id: 'enrollment-1', status: 'CANCELLED' });
    error = await service
      .requireLessonAccess(userId, { id: courseId, isFree: true })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.PERMISSION_DENIED);
  });

  it('keeps paid lesson content behind the paywall even when enrolled', async () => {
    const error = await service
      .requireLessonAccess(userId, { id: courseId, isFree: false })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.PERMISSION_DENIED);
    expect((error as AppException).message).toContain('trả phí');
  });
});
