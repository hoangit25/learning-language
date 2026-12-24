import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';

import { PublicationsController } from './publications.controller';
import { PublicationsService } from './publications.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string } | null;
  meta: { pagination?: Record<string, number> };
}

const courseId = '66666666-6666-4666-8666-666666666666';
const lessonId = '77777777-7777-4777-8777-777777777777';

const publication = {
  id: 'publication-1',
  courseId,
  publishedById: 'admin-1',
  version: 1,
  publishedAt: '2026-12-23T10:00:00.000Z',
};

const lessonVersion = {
  id: 'version-1',
  lessonId,
  version: 1,
  title: 'Lesson',
  contentBlocks: [],
};

describe('PublicationsController', () => {
  let app: INestApplication;
  const publicationsService = {
    publish: jest.fn(),
    listPublications: jest.fn(),
    listLessonVersions: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [PublicationsController],
      providers: [{ provide: PublicationsService, useValue: publicationsService }],
    })
      .overrideGuard(AccessTokenGuard)
      .useValue({
        canActivate: (context: {
          switchToHttp: () => { getRequest: () => Record<string, unknown> };
        }) => {
          context.switchToHttp().getRequest().auth = { userId: 'admin-1' };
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
    publicationsService.publish.mockReset();
    publicationsService.listPublications.mockReset();
    publicationsService.listLessonVersions.mockReset();
  });

  it('publishes a course for the current user', async () => {
    publicationsService.publish.mockResolvedValue({ id: courseId, status: 'PUBLISHED' });

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/publish`)
      .expect(201);

    expect((response.body as EnvelopeBody).data).toEqual({
      id: courseId,
      status: 'PUBLISHED',
    });
    expect(publicationsService.publish).toHaveBeenCalledWith(courseId, 'admin-1');
  });

  it('lists publications and lesson versions with pagination metadata', async () => {
    publicationsService.listPublications.mockResolvedValue({
      items: [publication],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });
    publicationsService.listLessonVersions.mockResolvedValue({
      items: [lessonVersion],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });

    const publications = await request(app.getHttpServer())
      .get(`/api/v1/admin/courses/${courseId}/publications`)
      .expect(200);

    const publicationsBody = publications.body as EnvelopeBody;
    expect(publicationsBody.data).toEqual([publication]);
    expect(publicationsBody.meta.pagination).toEqual({
      page: 1,
      pageSize: 20,
      total: 1,
      totalPages: 1,
    });

    const versions = await request(app.getHttpServer())
      .get(`/api/v1/admin/lessons/${lessonId}/versions`)
      .expect(200);

    const versionsBody = versions.body as EnvelopeBody;
    expect(versionsBody.data).toEqual([lessonVersion]);
    expect(versionsBody.meta.pagination).toEqual({
      page: 1,
      pageSize: 20,
      total: 1,
      totalPages: 1,
    });
  });

  it('rejects malformed ids before the service runs', async () => {
    await request(app.getHttpServer()).post('/api/v1/admin/courses/not-a-uuid/publish').expect(400);

    await request(app.getHttpServer()).get('/api/v1/admin/lessons/not-a-uuid/versions').expect(400);

    expect(publicationsService.publish).not.toHaveBeenCalled();
    expect(publicationsService.listLessonVersions).not.toHaveBeenCalled();
  });

  it('maps domain errors', async () => {
    publicationsService.publish.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_CONFLICT, 'Chỉ có thể xuất bản khóa học APPROVED')
    );

    let response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/publish`)
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_CONFLICT);

    publicationsService.listPublications.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Khóa học không tồn tại')
    );

    response = await request(app.getHttpServer())
      .get(`/api/v1/admin/courses/${courseId}/publications`)
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });
});
