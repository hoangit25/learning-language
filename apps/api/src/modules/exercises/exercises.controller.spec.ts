import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';

import { ExercisesController } from './exercises.controller';
import { ExercisesService } from './exercises.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string; details?: Array<{ field: string }> } | null;
}

const lessonId = '77777777-7777-4777-8777-777777777777';
const exerciseId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const exercise = {
  id: exerciseId,
  lessonId,
  type: 'TRUE_FALSE',
  prompt: 'The sky is blue',
  correctAnswer: { value: true },
};

describe('ExercisesController', () => {
  let app: INestApplication;
  const exercisesService = { create: jest.fn(), update: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ExercisesController],
      providers: [{ provide: ExercisesService, useValue: exercisesService }],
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
    exercisesService.create.mockReset();
    exercisesService.update.mockReset();
  });

  it('creates an exercise and trims the prompt', async () => {
    exercisesService.create.mockResolvedValue(exercise);

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .send({ type: 'TRUE_FALSE', prompt: '  The sky is blue  ', correctAnswer: { value: true } })
      .expect(201);

    expect((response.body as EnvelopeBody).data).toEqual(exercise);
    expect(exercisesService.create).toHaveBeenCalledWith(lessonId, {
      type: 'TRUE_FALSE',
      prompt: 'The sky is blue',
      correctAnswer: { value: true },
    });
  });

  it('rejects unsupported types, missing answers and bad ids', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .send({ type: 'WRITING', prompt: 'x', correctAnswer: {} })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .send({ type: 'TRUE_FALSE', prompt: 'x' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/admin/lessons/not-a-uuid/exercises')
      .send({ type: 'TRUE_FALSE', prompt: 'x', correctAnswer: { value: true } })
      .expect(400);

    expect(exercisesService.create).not.toHaveBeenCalled();
  });

  it('maps content validation errors from the service', async () => {
    exercisesService.create.mockRejectedValue(
      new AppException(ERROR_CODES.VALIDATION_ERROR, 'Nội dung bài tập không hợp lệ', [
        { field: 'correctAnswer.optionId', message: 'optionId không nằm trong danh sách lựa chọn' },
      ])
    );

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .send({
        type: 'MULTIPLE_CHOICE',
        prompt: 'Pick one',
        options: [
          { id: 'a', text: 'One' },
          { id: 'b', text: 'Two' },
        ],
        correctAnswer: { optionId: 'z' },
      })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe(
      'correctAnswer.optionId'
    );
  });

  it('updates an exercise and maps domain errors', async () => {
    exercisesService.update.mockResolvedValue({ ...exercise, points: 3 });

    let response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/exercises/${exerciseId}`)
      .send({ points: 3 })
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual(expect.objectContaining({ points: 3 }));

    exercisesService.update.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_CONFLICT, 'Chỉ có thể chỉnh sửa bài tập ở DRAFT')
    );

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/exercises/${exerciseId}`)
      .send({ points: 3 })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
  });
});
