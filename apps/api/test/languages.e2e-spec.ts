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

describe('Language catalogue E2E (real database)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let hiddenLanguageId = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();

    prisma = new PrismaClient();

    const hidden = await prisma.language.create({
      data: {
        code: 'xx-e2e',
        name: 'Hidden language',
        nativeName: 'Hidden',
        isActive: false,
        displayOrder: 99,
      },
      select: { id: true },
    });

    hiddenLanguageId = hidden.id;
  });

  afterAll(async () => {
    await prisma.language.deleteMany({ where: { code: 'xx-e2e' } });
    await prisma.$disconnect();
    await app.close();
  });

  it('lists the four seeded active languages in display order', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/languages').expect(200);

    const body = response.body as EnvelopeBody;
    const items = body.data as Array<{ code: string; name: string; nativeName: string }>;

    expect(body.success).toBe(true);
    expect(items.map((item) => item.code)).toEqual(['en', 'ja', 'zh', 'ko']);
    expect(items[1].nativeName).toBe('日本語');
    expect(body.meta.pagination).toEqual({ page: 1, pageSize: 20, total: 4, totalPages: 1 });
  });

  it('paginates the catalogue', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/languages?page=2&pageSize=2')
      .expect(200);

    const body = response.body as EnvelopeBody;
    const items = body.data as Array<{ code: string }>;

    expect(items.map((item) => item.code)).toEqual(['zh', 'ko']);
    expect(body.meta.pagination).toEqual({ page: 2, pageSize: 2, total: 4, totalPages: 2 });
  });

  it('reads one active language and hides inactive rows', async () => {
    const list = await request(app.getHttpServer()).get('/api/v1/languages').expect(200);
    const first = (list.body as EnvelopeBody).data as Array<{ id: string; code: string }>;

    const detail = await request(app.getHttpServer())
      .get(`/api/v1/languages/${first[0].id}`)
      .expect(200);

    expect((detail.body as EnvelopeBody).data).toEqual(
      expect.objectContaining({ code: 'en', isActive: true })
    );

    const hidden = await request(app.getHttpServer())
      .get(`/api/v1/languages/${hiddenLanguageId}`)
      .expect(404);

    expect((hidden.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');
  });

  it('rejects a malformed id with VALIDATION_ERROR', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/languages/not-a-uuid')
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe('VALIDATION_ERROR');
  });
});
