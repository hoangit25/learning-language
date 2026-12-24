import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';

import { CoursesController } from './courses.controller';
import { CoursesService } from './courses.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string; details?: Array<{ field: string }> } | null;
}

const languageId = '11111111-1111-4111-8111-111111111111';
const courseId = '66666666-6666-4666-8666-666666666666';

const validBody = {
  languageId,
  title: '  Beginner English  ',
  slug: '  Beginner-English  ',
  description: 'A starter course',
  isFree: false,
  priceVnd: 199000,
  learningObjectives: ['Greet people'],
};

describe('CoursesController', () => {
  let app: INestApplication;
  const coursesService = { create: jest.fn(), update: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CoursesController],
      providers: [{ provide: CoursesService, useValue: coursesService }],
    })
      .overrideGuard(AccessTokenGuard)
      .useValue({
        canActivate: (context: {
          switchToHttp: () => { getRequest: () => Record<string, unknown> };
        }) => {
          context.switchToHttp().getRequest().auth = { userId: 'editor-1' };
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
    coursesService.create.mockReset();
    coursesService.update.mockReset();
  });

  it('creates a course and normalises title and slug', async () => {
    coursesService.create.mockResolvedValue({ id: courseId, status: 'DRAFT' });

    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/courses')
      .send(validBody)
      .expect(201);

    expect((response.body as EnvelopeBody).data).toEqual({ id: courseId, status: 'DRAFT' });
    expect(coursesService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Beginner English',
        slug: 'beginner-english',
        priceVnd: 199000,
      }),
      'editor-1'
    );
  });

  it('rejects malformed slugs, missing objectives and negative prices', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/courses')
      .send({ ...validBody, slug: 'Not A Slug' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/admin/courses')
      .send({ ...validBody, learningObjectives: [] })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/admin/courses')
      .send({ ...validBody, priceVnd: -1 })
      .expect(400);

    expect(coursesService.create).not.toHaveBeenCalled();
  });

  it('maps price-rule violations to VALIDATION_ERROR with the field', async () => {
    coursesService.create.mockRejectedValue(
      new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu khóa học không hợp lệ', [
        { field: 'priceVnd', message: 'Khóa học miễn phí phải có giá 0' },
      ])
    );

    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/courses')
      .send({ ...validBody, isFree: true })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe('priceVnd');
  });

  it('updates a DRAFT course', async () => {
    coursesService.update.mockResolvedValue({ id: courseId, title: 'New title' });

    const response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/courses/${courseId}`)
      .send({ title: 'New title' })
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual({ id: courseId, title: 'New title' });
    expect(coursesService.update).toHaveBeenCalledWith(courseId, { title: 'New title' });
  });

  it('validates the id and maps domain errors', async () => {
    await request(app.getHttpServer())
      .patch('/api/v1/admin/courses/not-a-uuid')
      .send({ title: 'New title' })
      .expect(400);

    coursesService.update.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Khóa học không tồn tại')
    );

    let response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/courses/${courseId}`)
      .send({ title: 'New title' })
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);

    coursesService.update.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_CONFLICT, 'Chỉ có thể chỉnh sửa khóa học ở DRAFT')
    );

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/courses/${courseId}`)
      .send({ title: 'New title' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });
});
