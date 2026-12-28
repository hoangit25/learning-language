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

const vocabularyList = {
  lesson: { id: lessonId, title: 'Lesson one', slug: 'lesson-one', version: 2 },
  course: {
    id: 'course-1',
    title: 'English essentials',
    slug: 'english-essentials',
    status: 'PUBLISHED',
    language: { id: 'language-1', code: 'en', name: 'English' },
  },
  module: { id: 'module-1', title: 'Module one' },
  access: 'full',
  count: 1,
  items: [
    {
      displayOrder: 0,
      id: 'vocabulary-1',
      term: 'hello',
      reading: null,
      partOfSpeech: null,
      definition: 'A greeting',
      examples: [],
      difficulty: 1,
      tags: [],
      translations: [{ languageCode: 'vi', translation: 'xin chào', notes: null }],
    },
  ],
};

const grammarList = {
  lesson: { id: lessonId, title: 'Lesson one', slug: 'lesson-one', version: 2 },
  course: {
    id: 'course-1',
    title: 'English essentials',
    slug: 'english-essentials',
    status: 'PUBLISHED',
    language: { id: 'language-1', code: 'en', name: 'English' },
  },
  module: { id: 'module-1', title: 'Module one' },
  access: 'full',
  count: 1,
  items: [
    {
      displayOrder: 0,
      id: 'grammar-1',
      title: 'Present simple',
      explanation: 'Thì hiện tại đơn',
      structure: 'S + V(s/es)',
      examples: ['She works'],
      exceptions: null,
    },
  ],
};

describe('LessonsPlayerController', () => {
  let app: INestApplication;
  const lessonsService = {
    getForLearner: jest.fn(),
    listVocabularyForLearner: jest.fn(),
    listGrammarForLearner: jest.fn(),
  };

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
    lessonsService.listVocabularyForLearner.mockReset().mockResolvedValue(vocabularyList);
    lessonsService.listGrammarForLearner.mockReset().mockResolvedValue(grammarList);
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

  it('serves the vocabulary study list for the bearer identity', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/lessons/${lessonId}/vocabulary`)
      .set('x-test-user', 'learner-1')
      .expect(200);

    const body = response.body as EnvelopeBody;

    expect(body.success).toBe(true);
    expect(body.data).toEqual(expect.objectContaining({ count: 1, access: 'full' }));
    expect(lessonsService.listVocabularyForLearner).toHaveBeenCalledWith(lessonId, 'learner-1');
  });

  it('guards the vocabulary list with authentication and id validation', async () => {
    let response = await request(app.getHttpServer())
      .get(`/api/v1/lessons/${lessonId}/vocabulary`)
      .expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);

    response = await request(app.getHttpServer())
      .get('/api/v1/lessons/not-a-uuid/vocabulary')
      .set('x-test-user', 'learner-1')
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(lessonsService.listVocabularyForLearner).not.toHaveBeenCalled();
  });

  it('serves the grammar study list for the bearer identity', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/lessons/${lessonId}/grammar`)
      .set('x-test-user', 'learner-1')
      .expect(200);

    const body = response.body as EnvelopeBody;

    expect(body.success).toBe(true);
    expect(body.data).toEqual(expect.objectContaining({ count: 1, access: 'full' }));
    expect(lessonsService.listGrammarForLearner).toHaveBeenCalledWith(lessonId, 'learner-1');
  });

  it('guards the grammar list with authentication and id validation', async () => {
    let response = await request(app.getHttpServer())
      .get(`/api/v1/lessons/${lessonId}/grammar`)
      .expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);

    response = await request(app.getHttpServer())
      .get('/api/v1/lessons/not-a-uuid/grammar')
      .set('x-test-user', 'learner-1')
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(lessonsService.listGrammarForLearner).not.toHaveBeenCalled();
  });
});
