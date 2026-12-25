import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';

import { CourseCatalogueController } from './course-catalogue.controller';
import { CoursesService } from './courses.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string } | null;
  meta: { pagination?: Record<string, number> };
}

const languageId = '11111111-1111-4111-8111-111111111111';

const card = {
  id: '77777777-7777-4777-8777-777777777777',
  title: 'English essentials',
  slug: 'english-essentials',
  shortDescription: null,
  thumbnailUrl: null,
  isFree: true,
  priceVnd: 0,
  estimatedHours: null,
  publishedAt: new Date('2026-12-20T09:00:00.000Z'),
  version: 1,
  language: { id: languageId, code: 'en', name: 'English' },
  category: null,
  level: null,
};

const courseId = '77777777-7777-4777-8777-777777777777';

const detail = {
  ...card,
  description: 'Full description',
  learningObjectives: ['Objective'],
  prerequisites: [],
  curriculum: {
    moduleCount: 1,
    lessonCount: 1,
    totalEstimatedMinutes: 20,
    modules: [],
  },
};

describe('CourseCatalogueController', () => {
  let app: INestApplication;
  const coursesService = { listPublished: jest.fn(), getPublishedDetail: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CourseCatalogueController],
      providers: [{ provide: CoursesService, useValue: coursesService }],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    coursesService.listPublished.mockReset();
    coursesService.getPublishedDetail.mockReset();
  });

  it('returns the published catalogue with pagination metadata', async () => {
    coursesService.listPublished.mockResolvedValue({
      items: [card],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });

    const response = await request(app.getHttpServer()).get('/api/v1/courses').expect(200);

    const body = response.body as EnvelopeBody;

    expect(body.success).toBe(true);
    expect(body.data).toEqual([expect.objectContaining({ slug: 'english-essentials' })]);
    expect(body.meta.pagination).toEqual({ page: 1, pageSize: 20, total: 1, totalPages: 1 });
    expect(coursesService.listPublished).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, pageSize: 20 })
    );
  });

  it('coerces the documented filters before calling the service', async () => {
    coursesService.listPublished.mockResolvedValue({
      items: [],
      pagination: { page: 2, pageSize: 5, total: 0, totalPages: 0 },
    });

    await request(app.getHttpServer())
      .get(`/api/v1/courses?languageId=${languageId}&isFree=true&q=%20english%20&page=2&pageSize=5`)
      .expect(200);

    expect(coursesService.listPublished).toHaveBeenCalledWith(
      expect.objectContaining({
        languageId,
        isFree: true,
        q: 'english',
        page: 2,
        pageSize: 5,
      })
    );
  });

  it('rejects malformed filters before the service runs', async () => {
    let response = await request(app.getHttpServer())
      .get('/api/v1/courses?languageId=not-a-uuid')
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);

    response = await request(app.getHttpServer()).get('/api/v1/courses?isFree=maybe').expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);

    response = await request(app.getHttpServer()).get('/api/v1/courses?sort=price').expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(coursesService.listPublished).not.toHaveBeenCalled();
  });

  it('returns the published course detail', async () => {
    coursesService.getPublishedDetail.mockResolvedValue(detail);

    const response = await request(app.getHttpServer())
      .get(`/api/v1/courses/${courseId}`)
      .expect(200);

    const body = response.body as EnvelopeBody;

    expect(body.success).toBe(true);
    expect(body.data).toEqual(
      expect.objectContaining({
        id: courseId,
        title: 'English essentials',
        curriculum: expect.objectContaining({ moduleCount: 1, lessonCount: 1 }),
      })
    );
    expect(coursesService.getPublishedDetail).toHaveBeenCalledWith(courseId);
  });

  it('rejects a malformed course id before the service runs', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/courses/not-a-uuid')
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(coursesService.getPublishedDetail).not.toHaveBeenCalled();
  });
});
