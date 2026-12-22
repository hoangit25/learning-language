import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';

import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string } | null;
}

const languageId = '11111111-1111-4111-8111-111111111111';

const tree = [
  {
    id: 'c1',
    parentId: null,
    name: 'General English',
    slug: 'general-english',
    description: null,
    displayOrder: 1,
    isActive: true,
    children: [],
  },
];

describe('CategoriesController', () => {
  let app: INestApplication;
  const categoriesService = { tree: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [{ provide: CategoriesService, useValue: categoriesService }],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    categoriesService.tree.mockReset();
  });

  it('returns the category tree of a language', async () => {
    categoriesService.tree.mockResolvedValue(tree);

    const response = await request(app.getHttpServer())
      .get(`/api/v1/languages/${languageId}/categories`)
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual(tree);
    expect(categoriesService.tree).toHaveBeenCalledWith(languageId);
  });

  it('rejects a malformed language id', async () => {
    await request(app.getHttpServer()).get('/api/v1/languages/not-a-uuid/categories').expect(400);

    expect(categoriesService.tree).not.toHaveBeenCalled();
  });

  it('maps an unknown language to RESOURCE_NOT_FOUND', async () => {
    categoriesService.tree.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Ngôn ngữ không tồn tại')
    );

    const response = await request(app.getHttpServer())
      .get(`/api/v1/languages/${languageId}/categories`)
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });
});
