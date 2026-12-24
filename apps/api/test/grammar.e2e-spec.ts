import { randomUUID } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/setup-app';

interface EnvelopeBody {
  success: boolean;
  data: Record<string, unknown> | null;
  error: { code: string; details?: Array<{ field: string }> } | null;
}

const password = 'mật khẩu rất dài và an toàn';

describe('Grammar management E2E (real database and guards)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  const editorEmail = `e2e.grammar.editor.${randomUUID()}@example.com`;
  const studentEmail = `e2e.grammar.student.${randomUUID()}@example.com`;
  const title = `e2e grammar ${randomUUID()}`;

  let editorToken = '';
  let studentToken = '';
  let englishId = '';
  let englishLevelId = '';
  let japaneseLevelId = '';
  let grammarId = '';

  async function registerAndLogin(email: string): Promise<{ id: string; token: string }> {
    const registration = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password, displayName: 'E2E Grammar' })
      .expect(201);

    const user = (registration.body as { data: { user: { id: string } } }).data.user;

    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);

    return {
      id: user.id,
      token: (login.body as { data: { accessToken: string } }).data.accessToken,
    };
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();

    prisma = new PrismaClient();

    const [english, japanese] = await Promise.all([
      prisma.language.findUnique({ where: { code: 'en' }, select: { id: true } }),
      prisma.language.findUnique({ where: { code: 'ja' }, select: { id: true } }),
    ]);

    if (!english || !japanese) {
      throw new Error('Languages are not seeded');
    }

    englishId = english.id;

    const [englishLevel, japaneseLevel] = await Promise.all([
      prisma.proficiencyLevel.findFirst({
        where: { code: 'A1', frameworkVersion: { framework: { languageId: english.id } } },
        select: { id: true },
      }),
      prisma.proficiencyLevel.findFirst({
        where: { code: 'N5', frameworkVersion: { framework: { languageId: japanese.id } } },
        select: { id: true },
      }),
    ]);

    if (!englishLevel || !japaneseLevel) {
      throw new Error('Levels are not seeded');
    }

    englishLevelId = englishLevel.id;
    japaneseLevelId = japaneseLevel.id;

    const editor = await registerAndLogin(editorEmail);
    editorToken = editor.token;

    const role = await prisma.role.findUnique({
      where: { name: 'CONTENT_EDITOR' },
      select: { id: true },
    });

    if (!role) {
      throw new Error('CONTENT_EDITOR role is not seeded');
    }

    await prisma.userRole.create({ data: { userId: editor.id, roleId: role.id } });

    studentToken = (await registerAndLogin(studentEmail)).token;
  });

  afterAll(async () => {
    await prisma.grammarPoint.deleteMany({ where: { title } });
    await prisma.user.deleteMany({ where: { email: { in: [editorEmail, studentEmail] } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('creates a grammar point tied to a level', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/grammar')
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        languageId: englishId,
        levelId: englishLevelId,
        title: `  ${title}  `,
        explanation: 'Used for habits',
        structure: 'S + V',
        examples: ['I work'],
        displayOrder: 1,
      })
      .expect(201);

    const point = (response.body as EnvelopeBody).data as Record<string, unknown>;

    grammarId = String(point.id);
    expect(point.title).toBe(title);
    expect(point.levelId).toBe(englishLevelId);
  });

  it('rejects duplicates, cross-language levels and invalid payloads', async () => {
    let response = await request(app.getHttpServer())
      .post('/api/v1/admin/grammar')
      .set('authorization', `Bearer ${editorToken}`)
      .send({ languageId: englishId, title, explanation: 'Duplicate' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    response = await request(app.getHttpServer())
      .post('/api/v1/admin/grammar')
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        languageId: englishId,
        levelId: japaneseLevelId,
        title: `${title} level`,
        explanation: 'x',
      })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe('levelId');

    await request(app.getHttpServer())
      .post('/api/v1/admin/grammar')
      .set('authorization', `Bearer ${editorToken}`)
      .send({ languageId: englishId, title: `${title} invalid`, explanation: '   ' })
      .expect(400);
  });

  it('updates fields and clears the level', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/grammar/${grammarId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ explanation: 'Updated explanation', levelId: null })
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual(
      expect.objectContaining({ explanation: 'Updated explanation', levelId: null })
    );
  });

  it('enforces authentication and content permissions', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/grammar')
      .send({ languageId: englishId, title: `${title} noauth`, explanation: 'x' })
      .expect(401);

    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/grammar')
      .set('authorization', `Bearer ${studentToken}`)
      .send({ languageId: englishId, title: `${title} student`, explanation: 'x' })
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');
  });

  it('returns 404 for an unknown grammar point', async () => {
    const response = await request(app.getHttpServer())
      .patch('/api/v1/admin/grammar/99999999-9999-4999-8999-999999999999')
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: 'Missing' })
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');
  });
});
