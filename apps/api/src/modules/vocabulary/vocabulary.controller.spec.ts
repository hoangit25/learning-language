import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';

import { VocabularyController } from './vocabulary.controller';
import { VocabularyService } from './vocabulary.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string; details?: Array<{ field: string }> } | null;
}

const languageId = '11111111-1111-4111-8111-111111111111';
const vocabularyId = '99999999-9999-4999-8999-999999999999';
const lessonId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const entry = {
  id: vocabularyId,
  languageId,
  term: 'hello',
  translations: [{ languageCode: 'vi', translation: 'xin chào' }],
};

describe('VocabularyController', () => {
  let app: INestApplication;
  const vocabularyService = {
    create: jest.fn(),
    update: jest.fn(),
    attachToLesson: jest.fn(),
    detachFromLesson: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [VocabularyController],
      providers: [{ provide: VocabularyService, useValue: vocabularyService }],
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
    vocabularyService.create.mockReset();
    vocabularyService.update.mockReset();
    vocabularyService.attachToLesson.mockReset();
    vocabularyService.detachFromLesson.mockReset();
  });

  it('creates an entry and normalises term and language codes', async () => {
    vocabularyService.create.mockResolvedValue(entry);

    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/vocabulary')
      .send({
        languageId,
        term: '  Hello  ',
        definition: 'A greeting',
        translations: [{ languageCode: 'VI', translation: 'xin chào' }],
      })
      .expect(201);

    expect((response.body as EnvelopeBody).data).toEqual(entry);
    expect(vocabularyService.create).toHaveBeenCalledWith({
      languageId,
      term: 'Hello',
      definition: 'A greeting',
      translations: [{ languageCode: 'vi', translation: 'xin chào' }],
    });
  });

  it('rejects invalid difficulty, language codes and empty definitions', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/vocabulary')
      .send({ languageId, term: 'hello', definition: 'x', difficulty: 0 })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/admin/vocabulary')
      .send({
        languageId,
        term: 'hello',
        definition: 'x',
        translations: [{ languageCode: 'vietnamese', translation: 'xin chào' }],
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/admin/vocabulary')
      .send({ languageId, term: 'hello', definition: '   ' })
      .expect(400);

    expect(vocabularyService.create).not.toHaveBeenCalled();
  });

  it('maps duplicate translation errors from the service', async () => {
    vocabularyService.create.mockRejectedValue(
      new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu từ vựng không hợp lệ', [
        { field: 'translations[1].languageCode', message: 'Mỗi ngôn ngữ chỉ được có một bản dịch' },
      ])
    );

    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/vocabulary')
      .send({
        languageId,
        term: 'hello',
        definition: 'x',
        translations: [
          { languageCode: 'vi', translation: 'a' },
          { languageCode: 'vi', translation: 'b' },
        ],
      })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe(
      'translations[1].languageCode'
    );
  });

  it('updates an entry and maps domain errors', async () => {
    vocabularyService.update.mockResolvedValue({ ...entry, difficulty: 3 });

    let response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/vocabulary/${vocabularyId}`)
      .send({ difficulty: 3 })
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual(
      expect.objectContaining({ difficulty: 3 })
    );

    await request(app.getHttpServer())
      .patch('/api/v1/admin/vocabulary/not-a-uuid')
      .send({ difficulty: 3 })
      .expect(400);

    vocabularyService.update.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Từ vựng không tồn tại')
    );

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/vocabulary/${vocabularyId}`)
      .send({ difficulty: 3 })
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });

  it('attaches a vocabulary entry to a lesson', async () => {
    vocabularyService.attachToLesson.mockResolvedValue({
      id: 'link-1',
      lessonId,
      vocabularyId,
      displayOrder: 0,
    });

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .send({ vocabularyId, displayOrder: 0 })
      .expect(201);

    expect((response.body as EnvelopeBody).data).toEqual(
      expect.objectContaining({ lessonId, vocabularyId })
    );
    expect(vocabularyService.attachToLesson).toHaveBeenCalledWith(lessonId, {
      vocabularyId,
      displayOrder: 0,
    });
  });

  it('validates the attach payload before the service runs', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .send({ vocabularyId: 'not-a-uuid' })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .send({ vocabularyId, displayOrder: -1 })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .send({ vocabularyId, lessonId })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/admin/lessons/not-a-uuid/vocabulary')
      .send({ vocabularyId })
      .expect(400);

    expect(vocabularyService.attachToLesson).not.toHaveBeenCalled();
  });

  it('maps duplicate and frozen-course attach conflicts', async () => {
    vocabularyService.attachToLesson.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_CONFLICT, 'Từ vựng đã được gắn vào bài học này')
    );

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .send({ vocabularyId })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });

  it('detaches an attachment and maps a missing link', async () => {
    vocabularyService.detachFromLesson.mockResolvedValue({ removed: true });

    let response = await request(app.getHttpServer())
      .delete(`/api/v1/admin/lessons/${lessonId}/vocabulary/${vocabularyId}`)
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual({ removed: true });
    expect(vocabularyService.detachFromLesson).toHaveBeenCalledWith(lessonId, vocabularyId);

    vocabularyService.detachFromLesson.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Từ vựng chưa được gắn vào bài học này')
    );

    response = await request(app.getHttpServer())
      .delete(`/api/v1/admin/lessons/${lessonId}/vocabulary/${vocabularyId}`)
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });
});
