import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';

import { LessonsController } from './lessons.controller';
import { LessonsService } from './lessons.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string; details?: Array<{ field: string }> } | null;
}

const moduleId = '77777777-7777-4777-8777-777777777777';
const lessonId = '88888888-8888-4888-8888-888888888888';

const lessonRecord = {
  id: lessonId,
  moduleId,
  title: 'Lesson 1',
  slug: 'lesson-1',
  summary: null,
  contentBlocks: [{ type: 'paragraph', text: 'Hello' }],
  contentVersion: 1,
};

describe('LessonsController', () => {
  let app: INestApplication;
  const lessonsService = { create: jest.fn(), update: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [LessonsController],
      providers: [{ provide: LessonsService, useValue: lessonsService }],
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
    lessonsService.create.mockReset();
    lessonsService.update.mockReset();
  });

  it('creates a lesson and normalises title/slug', async () => {
    lessonsService.create.mockResolvedValue(lessonRecord);

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .send({
        title: '  Lesson 1  ',
        slug: '  Lesson-1  ',
        contentBlocks: [{ type: 'paragraph', text: 'Hello' }],
      })
      .expect(201);

    expect((response.body as EnvelopeBody).data).toEqual(lessonRecord);
    expect(lessonsService.create).toHaveBeenCalledWith(moduleId, {
      title: 'Lesson 1',
      slug: 'lesson-1',
      contentBlocks: [{ type: 'paragraph', text: 'Hello' }],
    });
  });

  it('rejects malformed payloads before the service runs', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .send({ title: 'Lesson', slug: 'lesson', contentBlocks: 'nope' })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .send({
        title: 'Lesson',
        slug: 'lesson',
        contentBlocks: [],
        estimatedMinutes: -1,
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/admin/modules/not-a-uuid/lessons')
      .send({ title: 'Lesson', slug: 'lesson', contentBlocks: [] })
      .expect(400);

    expect(lessonsService.create).not.toHaveBeenCalled();
  });

  it('maps block-level validation errors from the service', async () => {
    lessonsService.create.mockRejectedValue(
      new AppException(ERROR_CODES.VALIDATION_ERROR, 'Nội dung bài học không hợp lệ', [
        { field: 'contentBlocks[0].type', message: 'Loại block không hợp lệ' },
      ])
    );

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .send({
        title: 'Lesson',
        slug: 'lesson',
        contentBlocks: [{ type: 'video', url: 'https://example.com/v.mp4' }],
      })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe(
      'contentBlocks[0].type'
    );
  });

  it('updates a lesson and maps domain errors', async () => {
    lessonsService.update.mockResolvedValue({ ...lessonRecord, title: 'Renamed' });

    let response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/lessons/${lessonId}`)
      .send({ title: 'Renamed' })
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual(
      expect.objectContaining({ title: 'Renamed' })
    );

    await request(app.getHttpServer())
      .patch('/api/v1/admin/lessons/not-a-uuid')
      .send({ title: 'Renamed' })
      .expect(400);

    lessonsService.update.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Bài học không tồn tại')
    );

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/lessons/${lessonId}`)
      .send({ title: 'Renamed' })
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });
});
