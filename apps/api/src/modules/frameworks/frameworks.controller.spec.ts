import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';

import { FrameworksController, LanguageFrameworksController } from './frameworks.controller';
import { FrameworksService } from './frameworks.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string } | null;
  meta: { pagination?: Record<string, number> };
}

const frameworkId = '22222222-2222-4222-8222-222222222222';
const languageId = '11111111-1111-4111-8111-111111111111';

const framework = {
  id: frameworkId,
  code: 'CEFR',
  name: 'Common European Framework of Reference',
  description: 'CEFR proficiency levels A1 to C2.',
  isActive: true,
};

const frameworkWithLevels = {
  ...framework,
  versions: [
    {
      id: '33333333-3333-4333-8333-333333333333',
      version: '2020',
      name: 'CEFR Companion Volume (2020)',
      levels: [{ id: 'l1', code: 'A1', name: 'A1', displayOrder: 1, isActive: true }],
    },
  ],
};

describe('Frameworks controllers', () => {
  let app: INestApplication;
  const frameworksService = { listByLanguage: jest.fn(), getWithLevels: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [LanguageFrameworksController, FrameworksController],
      providers: [{ provide: FrameworksService, useValue: frameworksService }],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    frameworksService.listByLanguage.mockReset();
    frameworksService.getWithLevels.mockReset();
  });

  it('lists frameworks of a language with pagination metadata', async () => {
    frameworksService.listByLanguage.mockResolvedValue({
      items: [framework],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });

    const response = await request(app.getHttpServer())
      .get(`/api/v1/languages/${languageId}/frameworks`)
      .expect(200);

    const body = response.body as EnvelopeBody;

    expect(body.data).toEqual([framework]);
    expect(body.meta.pagination).toEqual({ page: 1, pageSize: 20, total: 1, totalPages: 1 });
    expect(frameworksService.listByLanguage).toHaveBeenCalledWith(languageId, {
      page: 1,
      pageSize: 20,
    });
  });

  it('rejects a malformed language id', async () => {
    await request(app.getHttpServer()).get('/api/v1/languages/not-a-uuid/frameworks').expect(400);

    expect(frameworksService.listByLanguage).not.toHaveBeenCalled();
  });

  it('maps an unknown language to RESOURCE_NOT_FOUND', async () => {
    frameworksService.listByLanguage.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Ngôn ngữ không tồn tại')
    );

    const response = await request(app.getHttpServer())
      .get(`/api/v1/languages/${languageId}/frameworks`)
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });

  it('returns a framework with versions and levels', async () => {
    frameworksService.getWithLevels.mockResolvedValue(frameworkWithLevels);

    const response = await request(app.getHttpServer())
      .get(`/api/v1/frameworks/${frameworkId}/levels`)
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual(frameworkWithLevels);
    expect(frameworksService.getWithLevels).toHaveBeenCalledWith(frameworkId);
  });

  it('rejects a malformed framework id and an unknown framework', async () => {
    await request(app.getHttpServer()).get('/api/v1/frameworks/not-a-uuid/levels').expect(400);

    frameworksService.getWithLevels.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Khung năng lực không tồn tại')
    );

    const response = await request(app.getHttpServer())
      .get(`/api/v1/frameworks/${frameworkId}/levels`)
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });
});
