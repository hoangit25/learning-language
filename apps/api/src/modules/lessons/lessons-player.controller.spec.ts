import type { INestApplication } from '@nestjs/common';
import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';

import { LessonsPlayerController } from './lessons-player.controller';
import { LessonsService } from './lessons.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string } | null;
}

const lessonId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const player = {
  lesson: { id: lessonId, title: 'Lesson one', slug: 'lesson-one', version: 2 },
  content: { version: 2, source: 'snapshot', publishedAt: null, blocks: [] },
  course: { id: 'course-1', title: 'English essentials', isFree: true },
  module: { id: 'module-1', title: 'Module one' },
  access: 'full',
};

describe('LessonsPlayerController', () => {
  let app: INestApplication;
  const lessonsService = { getForLearner: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [LessonsPlayerController],
      providers: [{ provide: LessonsService, useValue: lessonsService }],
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
    lessonsService.getForLearner.mockReset().mockResolvedValue(player);
  });

  it('returns the lesson for the bearer identity', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/lessons/${lessonId}`)
      .set('x-test-user', 'learner-1')
      .expect(200);

    const body = response.body as EnvelopeBody;

    expect(body.success).toBe(true);
    expect(body.data).toEqual(expect.objectContaining({ access: 'full' }));
    expect(lessonsService.getForLearner).toHaveBeenCalledWith(lessonId, 'learner-1');
  });

  it('requires authentication', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/lessons/${lessonId}`)
      .expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);
    expect(lessonsService.getForLearner).not.toHaveBeenCalled();
  });

  it('rejects a malformed lesson id before the service runs', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/lessons/not-a-uuid')
      .set('x-test-user', 'learner-1')
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(lessonsService.getForLearner).not.toHaveBeenCalled();
  });
});
