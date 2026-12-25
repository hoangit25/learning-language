import type { INestApplication } from '@nestjs/common';
import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';

import { EnrollmentsController } from './enrollments.controller';
import { EnrollmentsService } from './enrollments.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string } | null;
  meta: { pagination?: Record<string, number> };
}

const courseId = '66666666-6666-4666-8666-666666666666';

const result = {
  enrollment: {
    id: '99999999-9999-4999-8999-999999999999',
    status: 'ACTIVE',
    enrolledAt: new Date('2026-12-25T09:00:00.000Z'),
    course: { id: courseId, title: 'English essentials', isFree: true },
  },
  access: 'full',
  created: true,
};

describe('EnrollmentsController', () => {
  let app: INestApplication;
  const enrollmentsService = { enroll: jest.fn(), listMine: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [EnrollmentsController],
      providers: [{ provide: EnrollmentsService, useValue: enrollmentsService }],
    })
      .overrideGuard(AccessTokenGuard)
      .useValue({
        canActivate: (context: {
          switchToHttp: () => {
            getRequest: () => { headers: Record<string, unknown>; auth?: unknown };
          };
        }) => {
          const request = context.switchToHttp().getRequest();
          const userId = request.headers['x-test-user'];

          if (typeof userId !== 'string' || userId.length === 0) {
            throw new UnauthorizedException('Authentication required');
          }

          request.auth = { userId };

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
    enrollmentsService.enroll.mockReset().mockResolvedValue(result);
    enrollmentsService.listMine.mockReset().mockResolvedValue({
      items: [{ ...result.enrollment, access: 'full' }],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
  });

  it('enrolls the bearer identity in a course', async () => {
    const response = await request(app.getHttpServer())
      .post(`/api/v1/courses/${courseId}/enroll`)
      .set('x-test-user', 'learner-1')
      .expect(201);

    const body = response.body as EnvelopeBody;

    expect(body.success).toBe(true);
    expect(body.data).toEqual(expect.objectContaining({ access: 'full', created: true }));
    expect(enrollmentsService.enroll).toHaveBeenCalledWith('learner-1', courseId);
  });

  it('lists the caller enrollments with pagination metadata', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/me/enrollments?page=1&pageSize=20')
      .set('x-test-user', 'learner-1')
      .expect(200);

    const body = response.body as EnvelopeBody;

    expect(body.data).toEqual([expect.objectContaining({ access: 'full' })]);
    expect(body.meta.pagination).toEqual({ page: 1, pageSize: 20, total: 1, totalPages: 1 });
    expect(enrollmentsService.listMine).toHaveBeenCalledWith(
      'learner-1',
      expect.objectContaining({ page: 1, pageSize: 20 })
    );
  });

  it('requires authentication on both endpoints', async () => {
    let response = await request(app.getHttpServer())
      .post(`/api/v1/courses/${courseId}/enroll`)
      .expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);

    response = await request(app.getHttpServer()).get('/api/v1/me/enrollments').expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);
    expect(enrollmentsService.enroll).not.toHaveBeenCalled();
    expect(enrollmentsService.listMine).not.toHaveBeenCalled();
  });

  it('rejects a malformed course id before the service runs', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/courses/not-a-uuid/enroll')
      .set('x-test-user', 'learner-1')
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(enrollmentsService.enroll).not.toHaveBeenCalled();
  });
});
