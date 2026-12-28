import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';

import { GrammarController } from './grammar.controller';
import { GrammarService } from './grammar.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string; details?: Array<{ field: string }> } | null;
}

const languageId = '11111111-1111-4111-8111-111111111111';
const grammarId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const lessonId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const grammar = {
  id: grammarId,
  languageId,
  title: 'Present simple',
  explanation: 'Used for habits',
};

describe('GrammarController', () => {
  let app: INestApplication;
  const grammarService = {
    create: jest.fn(),
    update: jest.fn(),
    attachToLesson: jest.fn(),
    detachFromLesson: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [GrammarController],
      providers: [{ provide: GrammarService, useValue: grammarService }],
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
    grammarService.create.mockReset();
    grammarService.update.mockReset();
    grammarService.attachToLesson.mockReset();
    grammarService.detachFromLesson.mockReset();
  });

  it('creates a grammar point with trimmed fields', async () => {
    grammarService.create.mockResolvedValue(grammar);

    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/grammar')
      .send({
        languageId,
        title: '  Present simple  ',
        explanation: '  Used for habits  ',
      })
      .expect(201);

    expect((response.body as EnvelopeBody).data).toEqual(grammar);
    expect(grammarService.create).toHaveBeenCalledWith({
      languageId,
      title: 'Present simple',
      explanation: 'Used for habits',
    });
  });

  it('rejects invalid payloads before the service runs', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/grammar')
      .send({ languageId, title: 'Present simple', explanation: '   ' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/admin/grammar')
      .send({ languageId: 'not-a-uuid', title: 'Present simple', explanation: 'x' })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/v1/admin/grammar/not-a-uuid')
      .send({ title: 'Renamed' })
      .expect(400);

    expect(grammarService.create).not.toHaveBeenCalled();
    expect(grammarService.update).not.toHaveBeenCalled();
  });

  it('maps level validation and duplicate-title errors', async () => {
    grammarService.create.mockRejectedValue(
      new AppException(ERROR_CODES.VALIDATION_ERROR, 'Dữ liệu ngữ pháp không hợp lệ', [
        { field: 'levelId', message: 'Cấp độ không thuộc ngôn ngữ' },
      ])
    );

    let response = await request(app.getHttpServer())
      .post('/api/v1/admin/grammar')
      .send({
        languageId,
        title: 'X',
        explanation: 'Y',
        levelId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe('levelId');

    grammarService.create.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_CONFLICT, 'Tiêu đề ngữ pháp đã tồn tại')
    );

    response = await request(app.getHttpServer())
      .post('/api/v1/admin/grammar')
      .send({ languageId, title: 'X', explanation: 'Y' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });

  it('updates a grammar point and maps not-found errors', async () => {
    grammarService.update.mockResolvedValue({ ...grammar, title: 'Renamed' });

    let response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/grammar/${grammarId}`)
      .send({ title: 'Renamed' })
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual(
      expect.objectContaining({ title: 'Renamed' })
    );

    grammarService.update.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Điểm ngữ pháp không tồn tại')
    );

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/grammar/${grammarId}`)
      .send({ title: 'Renamed' })
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });

  it('attaches a grammar point to a lesson', async () => {
    grammarService.attachToLesson.mockResolvedValue({
      id: 'link-1',
      lessonId,
      grammarPointId: grammarId,
      displayOrder: 0,
    });

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .send({ grammarPointId: grammarId, displayOrder: 0 })
      .expect(201);

    expect((response.body as EnvelopeBody).data).toEqual(
      expect.objectContaining({ lessonId, grammarPointId: grammarId })
    );
    expect(grammarService.attachToLesson).toHaveBeenCalledWith(lessonId, {
      grammarPointId: grammarId,
      displayOrder: 0,
    });
  });

  it('validates the attach payload before the service runs', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .send({ grammarPointId: 'not-a-uuid' })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .send({ grammarPointId: grammarId, displayOrder: -1 })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .send({ grammarPointId: grammarId, lessonId })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/admin/lessons/not-a-uuid/grammar')
      .send({ grammarPointId: grammarId })
      .expect(400);

    expect(grammarService.attachToLesson).not.toHaveBeenCalled();
  });

  it('maps duplicate and frozen-course attach conflicts', async () => {
    grammarService.attachToLesson.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_CONFLICT, 'Điểm ngữ pháp đã được gắn vào bài học này')
    );

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .send({ grammarPointId: grammarId })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });

  it('detaches an attachment and maps a missing link', async () => {
    grammarService.detachFromLesson.mockResolvedValue({ removed: true });

    let response = await request(app.getHttpServer())
      .delete(`/api/v1/admin/lessons/${lessonId}/grammar/${grammarId}`)
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual({ removed: true });
    expect(grammarService.detachFromLesson).toHaveBeenCalledWith(lessonId, grammarId);

    grammarService.detachFromLesson.mockRejectedValue(
      new AppException(
        ERROR_CODES.RESOURCE_NOT_FOUND,
        'Điểm ngữ pháp chưa được gắn vào bài học này'
      )
    );

    response = await request(app.getHttpServer())
      .delete(`/api/v1/admin/lessons/${lessonId}/grammar/${grammarId}`)
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });
});
