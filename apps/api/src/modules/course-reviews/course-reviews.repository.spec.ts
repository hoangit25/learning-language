import { PrismaService } from '../../prisma/prisma.service';

import { CourseReviewsRepository } from './course-reviews.repository';

interface TransactionMock {
  course: { updateMany: jest.Mock; findUniqueOrThrow: jest.Mock };
  contentReview: { create: jest.Mock };
}

interface PrismaMock {
  course: { findUnique: jest.Mock };
  $transaction: jest.Mock;
}

const course = { id: 'course-1', status: 'DRAFT', authorId: 'editor-1' };
const review = { id: 'review-1', courseId: 'course-1', decision: 'APPROVED' };

describe('CourseReviewsRepository', () => {
  let prisma: PrismaMock;
  let transaction: TransactionMock;
  let repository: CourseReviewsRepository;

  beforeEach(() => {
    transaction = {
      course: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: jest.fn().mockResolvedValue(course),
      },
      contentReview: { create: jest.fn().mockResolvedValue(review) },
    };

    prisma = {
      course: { findUnique: jest.fn().mockResolvedValue(course) },
      $transaction: jest.fn((callback: (client: TransactionMock) => unknown) =>
        callback(transaction)
      ),
    };

    repository = new CourseReviewsRepository(prisma as unknown as PrismaService);
  });

  it('submits a DRAFT course of the author for review', async () => {
    await expect(repository.submitForReview('course-1', 'editor-1')).resolves.toEqual(course);

    expect(transaction.course.updateMany).toHaveBeenCalledWith({
      where: { id: 'course-1', authorId: 'editor-1', status: 'DRAFT' },
      data: { status: 'IN_REVIEW' },
    });
  });

  it('reports null when the submit condition does not match', async () => {
    transaction.course.updateMany.mockResolvedValue({ count: 0 });

    await expect(repository.submitForReview('course-1', 'editor-1')).resolves.toBeNull();
  });

  it('records an approval and moves the course to APPROVED', async () => {
    await expect(
      repository.reviewCourse('course-1', 'reviewer-1', 'APPROVED', null)
    ).resolves.toEqual({ course, review });

    expect(transaction.course.updateMany).toHaveBeenCalledWith({
      where: { id: 'course-1', status: 'IN_REVIEW' },
      data: { status: 'APPROVED' },
    });
    expect(transaction.contentReview.create).toHaveBeenCalledWith({
      data: { courseId: 'course-1', reviewerId: 'reviewer-1', decision: 'APPROVED', comment: null },
      select: expect.objectContaining({ id: true, decision: true }),
    });
  });

  it('records a rejection and returns the course to DRAFT', async () => {
    await repository.reviewCourse('course-1', 'reviewer-1', 'REJECTED', 'Needs more detail');

    expect(transaction.course.updateMany).toHaveBeenCalledWith({
      where: { id: 'course-1', status: 'IN_REVIEW' },
      data: { status: 'DRAFT' },
    });
  });

  it('reports null when the course is no longer IN_REVIEW', async () => {
    transaction.course.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      repository.reviewCourse('course-1', 'reviewer-1', 'APPROVED', null)
    ).resolves.toBeNull();
    expect(transaction.contentReview.create).not.toHaveBeenCalled();
  });

  it('finds a course by id', async () => {
    await expect(repository.findCourseById('course-1')).resolves.toEqual(course);
  });
});
