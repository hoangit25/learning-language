import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { CourseReviewsRepository } from './course-reviews.repository';
import { CourseReviewsService } from './course-reviews.service';

const course = {
  id: 'course-1',
  status: 'DRAFT',
  authorId: 'editor-1',
};

const review = { id: 'review-1', courseId: 'course-1', decision: 'APPROVED' };

describe('CourseReviewsService', () => {
  const findCourseById = jest.fn();
  const submitForReview = jest.fn();
  const reviewCourse = jest.fn();
  let service: CourseReviewsService;

  beforeEach(() => {
    findCourseById.mockReset().mockResolvedValue(course);
    submitForReview.mockReset().mockResolvedValue({ ...course, status: 'IN_REVIEW' });
    reviewCourse
      .mockReset()
      .mockResolvedValue({ course: { ...course, status: 'APPROVED' }, review });

    service = new CourseReviewsService({
      findCourseById,
      submitForReview,
      reviewCourse,
    } as unknown as CourseReviewsRepository);
  });

  it('submits a DRAFT course of the author', async () => {
    await expect(service.submit('course-1', 'editor-1')).resolves.toEqual(
      expect.objectContaining({ status: 'IN_REVIEW' })
    );
    expect(submitForReview).toHaveBeenCalledWith('course-1', 'editor-1');
  });

  it('rejects unknown courses, non-authors and non-DRAFT statuses on submit', async () => {
    findCourseById.mockResolvedValue(null);
    let error = await service.submit('course-1', 'editor-1').catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    findCourseById.mockResolvedValue(course);
    error = await service.submit('course-1', 'other-user').catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.PERMISSION_DENIED);

    findCourseById.mockResolvedValue({ ...course, status: 'IN_REVIEW' });
    error = await service.submit('course-1', 'editor-1').catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect(submitForReview).toHaveBeenCalledTimes(0);
  });

  it('approves a course under review', async () => {
    findCourseById.mockResolvedValue({ ...course, status: 'IN_REVIEW' });

    await expect(
      service.review('course-1', 'reviewer-1', { decision: 'APPROVED', comment: 'Looks good' })
    ).resolves.toEqual(expect.objectContaining({ review }));

    expect(reviewCourse).toHaveBeenCalledWith('course-1', 'reviewer-1', 'APPROVED', 'Looks good');
  });

  it('requires a comment when rejecting', async () => {
    findCourseById.mockResolvedValue({ ...course, status: 'IN_REVIEW' });

    const error = await service
      .review('course-1', 'reviewer-1', { decision: 'REJECTED', comment: '   ' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect((error as AppException).details?.[0]?.field).toBe('comment');
    expect(reviewCourse).not.toHaveBeenCalled();
  });

  it('blocks self-approval and non-IN_REVIEW states', async () => {
    findCourseById.mockResolvedValue({ ...course, status: 'IN_REVIEW' });
    let error = await service
      .review('course-1', 'editor-1', { decision: 'APPROVED' })
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.PERMISSION_DENIED);

    findCourseById.mockResolvedValue({ ...course, status: 'DRAFT' });
    error = await service
      .review('course-1', 'reviewer-1', { decision: 'APPROVED' })
      .catch((thrown: unknown) => thrown);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });

  it('maps a lost race to RESOURCE_CONFLICT', async () => {
    findCourseById.mockResolvedValue({ ...course, status: 'IN_REVIEW' });
    reviewCourse.mockResolvedValue(null);

    const error = await service
      .review('course-1', 'reviewer-1', { decision: 'APPROVED' })
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });
});
