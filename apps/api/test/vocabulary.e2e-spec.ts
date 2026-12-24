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

describe('Vocabulary management E2E (real database and guards)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  const editorEmail = `e2e.vocab.editor.${randomUUID()}@example.com`;
  const studentEmail = `e2e.vocab.student.${randomUUID()}@example.com`;
  const term = `e2e-${randomUUID()}`;

  let editorToken = '';
  let studentToken = '';
  let englishId = '';
  let vocabularyId = '';

  async function registerAndLogin(email: string): Promise<{ id: string; token: string }> {
    const registration = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password, displayName: 'E2E Vocabulary' })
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

    const english = await prisma.language.findUnique({
      where: { code: 'en' },
      select: { id: true },
    });

    if (!english) {
      throw new Error('English language is not seeded');
    }

    englishId = english.id;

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
    await prisma.vocabularyTranslation.deleteMany({ where: { vocabulary: { term } } });
    await prisma.vocabulary.deleteMany({ where: { term } });
    await prisma.user.deleteMany({ where: { email: { in: [editorEmail, studentEmail] } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('creates a vocabulary entry with translations', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/vocabulary')
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        languageId: englishId,
        term: `  ${term}  `,
        reading: '/həˈloʊ/',
        partOfSpeech: 'noun',
        definition: 'A greeting',
        examples: ['Hello there'],
        difficulty: 2,
        tags: ['greeting'],
        translations: [
          { languageCode: 'vi', translation: 'xin chào' },
          { languageCode: 'en', translation: 'hello' },
        ],
      })
      .expect(201);

    const entry = (response.body as EnvelopeBody).data as Record<string, unknown>;

    vocabularyId = String(entry.id);
    expect(entry.term).toBe(term);
    expect(entry.difficulty).toBe(2);
    expect(
      (entry.translations as Array<{ languageCode: string }>).map((item) => item.languageCode)
    ).toEqual(['en', 'vi']);
  });

  it('rejects a duplicate term and invalid payloads', async () => {
    let response = await request(app.getHttpServer())
      .post('/api/v1/admin/vocabulary')
      .set('authorization', `Bearer ${editorToken}`)
      .send({ languageId: englishId, term, definition: 'Duplicate' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    response = await request(app.getHttpServer())
      .post('/api/v1/admin/vocabulary')
      .set('authorization', `Bearer ${editorToken}`)
      .send({ languageId: englishId, term: `${term}-bad`, definition: 'x', difficulty: 9 })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe('VALIDATION_ERROR');

    response = await request(app.getHttpServer())
      .post('/api/v1/admin/vocabulary')
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        languageId: englishId,
        term: `${term}-codes`,
        definition: 'x',
        translations: [
          { languageCode: 'vi', translation: 'a' },
          { languageCode: 'vi', translation: 'b' },
        ],
      })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe(
      'translations[1].languageCode'
    );
  });

  it('replaces translations on update', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/vocabulary/${vocabularyId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        difficulty: 4,
        translations: [{ languageCode: 'vi', translation: 'xin chào (cập nhật)' }],
      })
      .expect(200);

    const entry = (response.body as EnvelopeBody).data as Record<string, unknown>;

    expect(entry.difficulty).toBe(4);
    expect(entry.translations).toEqual([
      expect.objectContaining({ languageCode: 'vi', translation: 'xin chào (cập nhật)' }),
    ]);
  });

  it('enforces authentication and content permissions', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/admin/vocabulary')
      .send({ languageId: englishId, term: `${term}-noauth`, definition: 'x' })
      .expect(401);

    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/vocabulary')
      .set('authorization', `Bearer ${studentToken}`)
      .send({ languageId: englishId, term: `${term}-student`, definition: 'x' })
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');
  });

  it('returns 404 for an unknown vocabulary entry', async () => {
    const response = await request(app.getHttpServer())
      .patch('/api/v1/admin/vocabulary/99999999-9999-4999-8999-999999999999')
      .set('authorization', `Bearer ${editorToken}`)
      .send({ difficulty: 2 })
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');
  });
});
