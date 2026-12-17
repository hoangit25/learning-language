import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';

import { LanguagesController } from './languages.controller';
import { LanguagesService } from './languages.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string } | null;
  meta: { pagination?: Record<string, number> };
}

const language = {
  id: '11111111-1111-4111-8111-111111111111',
  code: 'en',
  name: 'English',
  nativeName: 'English',
  displayOrder: 1,
  isActive: true,
};

describe('LanguagesController', () => {
  let app: INestApplication;
  const languagesService = { list: jest.fn(), getById: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [LanguagesController],
      providers: [{ provide: LanguagesService, useValue: languagesService }],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    languagesService.list.mockReset();
    languagesService.getById.mockReset();
  });

  it('returns the catalogue with pagination metadata', async () => {
    languagesService.list.mockResolvedValue({
      items: [language],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });

    const response = await request(app.getHttpServer())
      .get('/api/v1/languages?page=1&pageSize=20')
      .expect(200);

    const body = response.body as EnvelopeBody;

    expect(body.success).toBe(true);
    expect(body.data).toEqual([language]);
    expect(body.meta.pagination).toEqual({ page: 1, pageSize: 20, total: 1, totalPages: 1 });
    expect(languagesService.list).toHaveBeenCalledWith({ page: 1, pageSize: 20 });
  });

  it('returns one language by id', async () => {
    languagesService.getById.mockResolvedValue(language);

    const response = await request(app.getHttpServer())
      .get(`/api/v1/languages/${language.id}`)
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual(language);
    expect(languagesService.getById).toHaveBeenCalledWith(language.id);
  });

  it('rejects a malformed id before the service runs', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/languages/not-a-uuid')
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(languagesService.getById).not.toHaveBeenCalled();
  });

  it('maps an unknown language to RESOURCE_NOT_FOUND', async () => {
    languagesService.getById.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Ngôn ngữ không tồn tại')
    );

    const response = await request(app.getHttpServer())
      .get(`/api/v1/languages/${language.id}`)
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });
});
