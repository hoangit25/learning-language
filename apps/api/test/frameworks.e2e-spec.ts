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

interface LanguageItem {
  id: string;
  code: string;
}

interface FrameworkItem {
  id: string;
  code: string;
}

interface FrameworkWithLevels {
  code: string;
  versions: Array<{ version: string; levels: Array<{ code: string; displayOrder: number }> }>;
}

describe('Learning frameworks E2E (real database)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let languages: Record<string, string>;
  let frameworkIds: Record<string, string>;
  let hiddenLevelId = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();

    prisma = new PrismaClient();

    const languageRows = await prisma.language.findMany({
      where: { code: { in: ['en', 'ja', 'zh', 'ko'] } },
      select: { id: true, code: true },
    });
    languages = Object.fromEntries(languageRows.map((row) => [row.code, row.id]));

    const frameworks = await prisma.learningFramework.findMany({
      where: { languageId: { in: Object.values(languages) } },
      select: { id: true, code: true },
    });
    frameworkIds = Object.fromEntries(frameworks.map((row) => [row.code, row.id]));

    const cefrVersion = await prisma.frameworkVersion.findFirst({
      where: { frameworkId: frameworkIds.CEFR },
      select: { id: true },
    });

    if (!cefrVersion) {
      throw new Error('CEFR version is not seeded');
    }

    const hidden = await prisma.proficiencyLevel.create({
      data: {
        frameworkVersionId: cefrVersion.id,
        code: 'X0-E2E',
        name: 'Hidden level',
        displayOrder: 99,
        isActive: false,
      },
      select: { id: true },
    });

    hiddenLevelId = hidden.id;
  });

  afterAll(async () => {
    await prisma.proficiencyLevel.deleteMany({ where: { id: hiddenLevelId } });
    await prisma.$disconnect();
    await app.close();
  });

  async function frameworksOf(languageCode: string): Promise<FrameworkItem[]> {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/languages/${languages[languageCode]}/frameworks`)
      .expect(200);

    return (response.body as EnvelopeBody).data as FrameworkItem[];
  }

  async function levelsOf(frameworkCode: string): Promise<FrameworkWithLevels> {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/frameworks/${frameworkIds[frameworkCode]}/levels`)
      .expect(200);

    return (response.body as EnvelopeBody).data as FrameworkWithLevels;
  }

  it('exposes CEFR levels A1-C2 for English and hides inactive levels', async () => {
    const frameworks = await frameworksOf('en');

    expect(frameworks.map((item) => item.code)).toEqual(['CEFR']);

    const cefr = await levelsOf('CEFR');

    expect(cefr.versions[0].version).toBe('2020');
    expect(cefr.versions[0].levels.map((level) => level.code)).toEqual([
      'A1',
      'A2',
      'B1',
      'B2',
      'C1',
      'C2',
    ]);
    expect(cefr.versions[0].levels.map((level) => level.code)).not.toContain('X0-E2E');
  });

  it('exposes JLPT N5-N1 for Japanese', async () => {
    const jlpt = await levelsOf('JLPT');

    expect(jlpt.versions[0].levels.map((level) => level.code)).toEqual([
      'N5',
      'N4',
      'N3',
      'N2',
      'N1',
    ]);
  });

  it('exposes HSK 2.0 levels 1-6 for Chinese (DEC-023)', async () => {
    const hsk = await levelsOf('HSK');

    expect(hsk.versions[0].version).toBe('2.0');
    expect(hsk.versions[0].levels.map((level) => level.code)).toEqual([
      'HSK1',
      'HSK2',
      'HSK3',
      'HSK4',
      'HSK5',
      'HSK6',
    ]);
  });

  it('exposes TOPIK levels 1-6 for Korean', async () => {
    const topik = await levelsOf('TOPIK');

    expect(topik.versions[0].levels.map((level) => level.code)).toEqual([
      'TOPIK1',
      'TOPIK2',
      'TOPIK3',
      'TOPIK4',
      'TOPIK5',
      'TOPIK6',
    ]);
  });

  it('returns 404 for an unknown framework and a malformed id', async () => {
    const missing = await request(app.getHttpServer())
      .get('/api/v1/frameworks/99999999-9999-4999-8999-999999999999/levels')
      .expect(404);

    expect((missing.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');

    await request(app.getHttpServer()).get('/api/v1/frameworks/not-a-uuid/levels').expect(400);
  });
});
