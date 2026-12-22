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
}

interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  children: CategoryNode[];
}

describe('Course categories E2E (real database)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let englishId = '';
  let hiddenCategoryId = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();

    prisma = new PrismaClient();

    const english = await prisma.language.findUnique({
      where: { code: 'en' },
      select: { id: true },
    });

    if (!english) {
      throw new Error('English language is not seeded');
    }

    englishId = english.id;

    const hidden = await prisma.courseCategory.create({
      data: {
        languageId: englishId,
        name: 'Hidden category',
        slug: 'hidden-e2e',
        displayOrder: 99,
        isActive: false,
      },
      select: { id: true },
    });

    hiddenCategoryId = hidden.id;
  });

  afterAll(async () => {
    await prisma.courseCategory.deleteMany({ where: { id: hiddenCategoryId } });
    await prisma.$disconnect();
    await app.close();
  });

  it('returns the seeded English category tree without inactive rows', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/languages/${englishId}/categories`)
      .expect(200);

    const categories = (response.body as EnvelopeBody).data as CategoryNode[];

    expect(categories.map((node) => node.slug)).toEqual([
      'general-english',
      'business-english',
      'exam-preparation',
    ]);
    expect(categories[2].children.map((node) => node.slug)).toEqual(['ielts', 'toefl']);
    expect(JSON.stringify(categories)).not.toContain('hidden-e2e');
  });

  it('returns categories for Japanese without a hierarchy', async () => {
    const japanese = await prisma.language.findUnique({
      where: { code: 'ja' },
      select: { id: true },
    });

    const response = await request(app.getHttpServer())
      .get(`/api/v1/languages/${japanese?.id}/categories`)
      .expect(200);

    const categories = (response.body as EnvelopeBody).data as CategoryNode[];

    expect(categories.map((node) => node.slug)).toEqual([
      'general-japanese',
      'business-japanese',
      'jlpt-preparation',
    ]);
    expect(categories.every((node) => node.children.length === 0)).toBe(true);
  });

  it('returns 404 for an unknown language and 400 for a malformed id', async () => {
    const missing = await request(app.getHttpServer())
      .get('/api/v1/languages/99999999-9999-4999-8999-999999999999/categories')
      .expect(404);

    expect((missing.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');

    await request(app.getHttpServer()).get('/api/v1/languages/not-a-uuid/categories').expect(400);
  });
});
