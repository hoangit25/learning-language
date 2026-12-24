import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';

import { CourseReviewsController } from './course-reviews.controller';
import { CourseReviewsService } from './course-reviews.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string; details?: Array<{ field: string }> } | null;
}

const courseId = '66666666-6666-4666-8666-666666666666';

const course = { id: courseId, status: 'IN_REVIEW' };
const review = { id: 'review-1', courseId, decision: 'APPROVED' };

describe('CourseReviewsController', () => {
  let app: INestApplication;
  const reviewsService = { submit: jest.fn(), review: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CourseReviewsController],
      providers: [{ provide: CourseReviewsService, useValue: reviewsService }],
    })
      .overrideGuard(AccessTokenGuard)
      .useValue({
        canActivate: (context: {
          switchToHttp: () => { getRequest: () => Record<string, unknown> };
        }) => {
          context.switchToHttp().getRequest().auth = { userId: 'reviewer-1' };
          return true;
        },
      })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    reviewsService.submit.mockReset();
    reviewsService.review.mockReset();
  });

  it('submits a course for review for the current user', async () => {
    reviewsService.submit.mockResolvedValue(course);

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .expect(201);

    expect((response.body as EnvelopeBody).data).toEqual(course);
    expect(reviewsService.submit).toHaveBeenCalledWith(courseId, 'reviewer-1');
  });

  it('reviews a course with a decision', async () => {
    reviewsService.review.mockResolvedValue({ course, review });

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .send({ decision: 'APPROVED', comment: 'Looks good' })
      .expect(201);

    expect((response.body as EnvelopeBody).data).toEqual({ course, review });
    expect(reviewsService.review).toHaveBeenCalledWith(courseId, 'reviewer-1', {
      decision: 'APPROVED',
      comment: 'Looks good',
    });
  });

  it('rejects invalid decisions, over-long comments and bad ids before the service', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .send({ decision: 'MAYBE' })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .send({ decision: 'REJECTED', comment: 'x'.repeat(2001) })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/admin/courses/not-a-uuid/submit-review')
      .expect(400);

    expect(reviewsService.review).not.toHaveBeenCalled();
    expect(reviewsService.submit).not.toHaveBeenCalled();
  });

  it('maps permission, not-found and conflict errors', async () => {
    reviewsService.review.mockRejectedValue(
      new AppException(ERROR_CODES.PERMISSION_DENIED, 'Tác giả không được tự duyệt')
    );

    let response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .send({ decision: 'APPROVED' })
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.PERMISSION_DENIED);

    reviewsService.submit.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Khóa học không tồn tại')
    );

    response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    reviewsService.review.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_CONFLICT, 'Sai trạng thái')
    );

    response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .send({ decision: 'REJECTED', comment: 'Fix it' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });
});
