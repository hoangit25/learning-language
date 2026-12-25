import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/setup-app';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string } | null;
  meta: { pagination?: Record<string, number> };
}

interface CatalogueCard {
  title: string;
  slug: string;
  isFree: boolean;
  priceVnd: number;
  version: number;
  category: unknown;
  level: unknown;
  language: { code: string; name: string };
}

const languageCode = 'xx-p401';

describe('Public course catalogue E2E (real database)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let languageId = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();

    prisma = new PrismaClient();

    const language = await prisma.language.create({
      data: {
        code: languageCode,
        name: 'Catalogue language',
        nativeName: 'Catalogue',
        displayOrder: 97,
      },
      select: { id: true },
    });

    languageId = language.id;

    await prisma.course.createMany({
      data: [
        {
          languageId,
          title: 'Alpha guide',
          slug: 'p401-alpha',
          description: 'Alpha description',
          status: 'PUBLISHED',
          isFree: true,
          priceVnd: 0,
          learningObjectives: ['Alpha objective'],
          publishedAt: new Date('2026-12-19T09:00:00.000Z'),
          version: 2,
        },
        {
          languageId,
          title: 'Beta guide',
          slug: 'p401-beta',
          description: 'Beta description',
          status: 'PUBLISHED',
          isFree: false,
          priceVnd: 199000,
          learningObjectives: ['Beta objective'],
          publishedAt: new Date('2026-12-20T09:00:00.000Z'),
        },
        {
          languageId,
          title: 'Gamma draft',
          slug: 'p401-gamma',
          description: 'Gamma description',
          status: 'DRAFT',
          isFree: true,
          priceVnd: 0,
          learningObjectives: ['Gamma objective'],
        },
        {
          languageId,
          title: 'Delta archived',
          slug: 'p401-delta',
          description: 'Delta description',
          status: 'ARCHIVED',
          isFree: true,
          priceVnd: 0,
          learningObjectives: ['Delta objective'],
          publishedAt: new Date('2026-12-21T09:00:00.000Z'),
        },
      ],
    });
  });

  afterAll(async () => {
    await prisma.course.deleteMany({ where: { languageId } });
    await prisma.language.delete({ where: { id: languageId } });
    await prisma.$disconnect();
    await app.close();
  });

  it('lists only published courses, newest publication first', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/courses?languageId=${languageId}&pageSize=10`)
      .expect(200);

    const body = response.body as EnvelopeBody;
    const items = body.data as CatalogueCard[];

    expect(body.success).toBe(true);
    expect(items.map((item) => item.slug)).toEqual(['p401-beta', 'p401-alpha']);
    expect(body.meta.pagination).toEqual({ page: 1, pageSize: 10, total: 2, totalPages: 1 });

    const [beta] = items;

    expect(beta).toEqual(
      expect.objectContaining({
        title: 'Beta guide',
        isFree: false,
        priceVnd: 199000,
        version: 1,
        category: null,
        level: null,
      })
    );
    expect(beta.language).toEqual({
      id: languageId,
      code: languageCode,
      name: 'Catalogue language',
    });
    expect(beta).not.toHaveProperty('authorId');
    expect(beta).not.toHaveProperty('description');
    expect(beta).not.toHaveProperty('status');
  });

  it('filters by price model and language', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/courses?languageId=${languageId}&isFree=true`)
      .expect(200);

    const body = response.body as EnvelopeBody;

    expect((body.data as CatalogueCard[]).map((item) => item.slug)).toEqual(['p401-alpha']);
    expect(body.meta.pagination).toEqual({ page: 1, pageSize: 20, total: 1, totalPages: 1 });
  });

  it('searches titles case-insensitively', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/courses?languageId=${languageId}&q=BETA`)
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual([
      expect.objectContaining({ slug: 'p401-beta' }),
    ]);
  });

  it('returns an empty page for a level that matches nothing', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/courses?levelId=00000000-0000-4000-8000-000000000000')
      .expect(200);

    const body = response.body as EnvelopeBody;

    expect(body.data).toEqual([]);
    expect(body.meta.pagination).toEqual({ page: 1, pageSize: 20, total: 0, totalPages: 0 });
  });

  it('rejects malformed catalogue parameters with VALIDATION_ERROR', async () => {
    const malformed = await request(app.getHttpServer())
      .get('/api/v1/courses?categoryId=not-a-uuid')
      .expect(400);

    expect((malformed.body as EnvelopeBody).error?.code).toBe('VALIDATION_ERROR');

    const invalidBoolean = await request(app.getHttpServer())
      .get('/api/v1/courses?isFree=yes')
      .expect(400);

    expect((invalidBoolean.body as EnvelopeBody).error?.code).toBe('VALIDATION_ERROR');

    const unknownParam = await request(app.getHttpServer())
      .get('/api/v1/courses?status=PUBLISHED')
      .expect(400);

    expect((unknownParam.body as EnvelopeBody).error?.code).toBe('VALIDATION_ERROR');
  });
});
