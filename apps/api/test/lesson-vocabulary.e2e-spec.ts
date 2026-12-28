import { randomUUID } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/setup-app';

interface FieldError {
  field: string;
  message: string;
}

interface EnvelopeBody {
  success: boolean;
  data: Record<string, unknown> | null;
  error: { code: string; message: string; details?: FieldError[] | null } | null;
}

interface VocabularyListBody {
  lesson: { id: string; title: string; slug: string; version: number };
  course: { id: string; status: string };
  module: { id: string; title: string };
  access: string;
  count: number;
  items: Array<{
    displayOrder: number;
    id: string;
    term: string;
    reading: string | null;
    translations: Array<{ languageCode: string; translation: string }>;
  }>;
}

const password = 'mật khẩu rất dài và an toàn';

const bearer = (token: string): Record<string, string> => ({ authorization: `Bearer ${token}` });

/**
 * Lesson vocabulary suite (P4-05). Authoring is driven through the guarded admin endpoints while the
 * course is DRAFT, the course is then reviewed and published, and the study list is read by an enrolled
 * learner exactly as the student client would.
 */
describe('Lesson vocabulary E2E (P4-05)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  const editorEmail = `e2e.p405.editor.${randomUUID()}@example.com`;
  const reviewerEmail = `e2e.p405.reviewer.${randomUUID()}@example.com`;
  const adminEmail = `e2e.p405.admin.${randomUUID()}@example.com`;
  const learnerEmail = `e2e.p405.learner.${randomUUID()}@example.com`;
  const strangerEmail = `e2e.p405.stranger.${randomUUID()}@example.com`;
  const createdEmails = [editorEmail, reviewerEmail, adminEmail, learnerEmail, strangerEmail];

  let languageId = '';
  let otherLanguageId = '';
  let courseId = '';
  let moduleId = '';
  let lessonId = '';
  let hiddenLessonId = '';
  let helloId = '';
  let byeId = '';
  let retiredId = '';
  let foreignId = '';
  let enrollmentId = '';

  let editorToken = '';
  let reviewerToken = '';
  let adminToken = '';
  let learnerToken = '';
  let strangerToken = '';

  const server = () => app.getHttpServer();

  async function createAccount(
    email: string,
    role: 'CONTENT_EDITOR' | 'CONTENT_REVIEWER' | 'ADMIN' | null
  ): Promise<string> {
    const registration = await request(server())
      .post('/api/v1/auth/register')
      .send({ email, password, displayName: 'E2E P405' })
      .expect(201);

    const userId = (registration.body as { data: { user: { id: string } } }).data.user.id;

    if (role) {
      const row = await prisma.role.findUnique({ where: { name: role }, select: { id: true } });

      if (!row) {
        throw new Error(`Role ${role} is not seeded`);
      }

      await prisma.userRole.create({ data: { userId, roleId: row.id } });
    }

    const login = await request(server())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);

    return (login.body as { data: { accessToken: string } }).data.accessToken;
  }

  async function createVocabulary(
    entryLanguageId: string,
    term: string,
    isActive = true
  ): Promise<string> {
    const row = await prisma.vocabulary.create({
      data: {
        languageId: entryLanguageId,
        term,
        reading: `${term}-reading`,
        partOfSpeech: 'noun',
        definition: `${term} definition`,
        examples: [`${term} example`],
        difficulty: 2,
        tags: ['p405'],
        isActive,
        translations: {
          create: [{ languageCode: 'vi', translation: `${term} (vi)`, notes: null }],
        },
      },
      select: { id: true },
    });

    return row.id;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();

    prisma = new PrismaClient();

    const language = await prisma.language.create({
      data: {
        code: 'xx-p405',
        name: 'Vocabulary language',
        nativeName: 'Vocabulary',
        displayOrder: 120,
      },
      select: { id: true },
    });
    languageId = language.id;

    const otherLanguage = await prisma.language.create({
      data: {
        code: 'xx-p405b',
        name: 'Other vocabulary language',
        nativeName: 'Other',
        displayOrder: 121,
      },
      select: { id: true },
    });
    otherLanguageId = otherLanguage.id;

    helloId = await createVocabulary(languageId, 'hello');
    byeId = await createVocabulary(languageId, 'bye');
    retiredId = await createVocabulary(languageId, 'retired', false);
    foreignId = await createVocabulary(otherLanguageId, 'foreign');

    editorToken = await createAccount(editorEmail, 'CONTENT_EDITOR');
    reviewerToken = await createAccount(reviewerEmail, 'CONTENT_REVIEWER');
    adminToken = await createAccount(adminEmail, 'ADMIN');
    learnerToken = await createAccount(learnerEmail, null);
    strangerToken = await createAccount(strangerEmail, null);

    const course = await request(server())
      .post('/api/v1/admin/courses')
      .set(bearer(editorToken))
      .send({
        languageId,
        title: 'Vocabulary course',
        slug: `p405-course-${randomUUID()}`,
        description: 'Course used by the lesson vocabulary suite',
        isFree: true,
        priceVnd: 0,
        learningObjectives: ['Học từ vựng của bài'],
      })
      .expect(201);

    courseId = String(((course.body as EnvelopeBody).data as Record<string, unknown>).id);

    const moduleResponse = await request(server())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .set(bearer(editorToken))
      .send({ title: 'Vocabulary module', displayOrder: 1 })
      .expect(201);

    moduleId = String(((moduleResponse.body as EnvelopeBody).data as Record<string, unknown>).id);

    const lesson = await request(server())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .set(bearer(editorToken))
      .send({
        title: 'Vocabulary lesson',
        slug: 'p405-lesson',
        contentBlocks: [{ type: 'paragraph', text: 'Học từ vựng' }],
        estimatedMinutes: 10,
        displayOrder: 1,
      })
      .expect(201);

    lessonId = String(((lesson.body as EnvelopeBody).data as Record<string, unknown>).id);
  });

  afterAll(async () => {
    const users = await prisma.user.findMany({
      where: { email: { in: createdEmails } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);

    await prisma.enrollment.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.lessonVocabulary.deleteMany({ where: { lesson: { module: { courseId } } } });
    await prisma.contentReview.deleteMany({ where: { courseId } });
    await prisma.publicationHistory.deleteMany({ where: { courseId } });
    await prisma.lessonVersion.deleteMany({ where: { lesson: { module: { courseId } } } });
    await prisma.exercise.deleteMany({ where: { lesson: { module: { courseId } } } });
    await prisma.lesson.deleteMany({ where: { module: { courseId } } });
    await prisma.courseModule.deleteMany({ where: { courseId } });
    await prisma.course.delete({ where: { id: courseId } });
    await prisma.vocabularyTranslation.deleteMany({
      where: { vocabulary: { languageId: { in: [languageId, otherLanguageId] } } },
    });
    await prisma.vocabulary.deleteMany({
      where: { languageId: { in: [languageId, otherLanguageId] } },
    });
    await prisma.language.deleteMany({ where: { id: { in: [languageId, otherLanguageId] } } });
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('guards the authoring surface with permissions and validation', async () => {
    await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .send({ vocabularyId: helloId })
      .expect(401);

    let response = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .set(bearer(learnerToken))
      .send({ vocabularyId: helloId })
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');

    response = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .set(bearer(editorToken))
      .send({ vocabularyId: 'not-a-uuid' })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe('VALIDATION_ERROR');

    await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .set(bearer(editorToken))
      .send({ vocabularyId: helloId, displayOrder: -1 })
      .expect(400);

    await request(server())
      .post('/api/v1/admin/lessons/00000000-0000-4000-8000-000000000000/vocabulary')
      .set(bearer(editorToken))
      .send({ vocabularyId: helloId })
      .expect(404);

    await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .set(bearer(editorToken))
      .send({ vocabularyId: '00000000-0000-4000-8000-000000000000' })
      .expect(404);
  });

  it('rejects inactive entries and entries of another language', async () => {
    let response = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .set(bearer(editorToken))
      .send({ vocabularyId: retiredId })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe('vocabularyId');
    expect((response.body as EnvelopeBody).error?.details?.[0]?.message).toContain('ngừng sử dụng');

    response = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .set(bearer(editorToken))
      .send({ vocabularyId: foreignId })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.message).toContain('ngôn ngữ');
  });

  it('attaches entries in order, refuses duplicates and detaches on request', async () => {
    const first = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .set(bearer(editorToken))
      .send({ vocabularyId: helloId })
      .expect(201);

    expect(((first.body as EnvelopeBody).data as { displayOrder: number }).displayOrder).toBe(0);

    const second = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .set(bearer(editorToken))
      .send({ vocabularyId: byeId })
      .expect(201);

    expect(((second.body as EnvelopeBody).data as { displayOrder: number }).displayOrder).toBe(1);

    const duplicate = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .set(bearer(editorToken))
      .send({ vocabularyId: helloId })
      .expect(409);

    expect((duplicate.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    await request(server())
      .delete(`/api/v1/admin/lessons/${lessonId}/vocabulary/${helloId}`)
      .set(bearer(editorToken))
      .expect(200);

    const missing = await request(server())
      .delete(`/api/v1/admin/lessons/${lessonId}/vocabulary/${helloId}`)
      .set(bearer(editorToken))
      .expect(404);

    expect((missing.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');

    const reattached = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .set(bearer(editorToken))
      .send({ vocabularyId: helloId, displayOrder: 5 })
      .expect(201);

    expect(((reattached.body as EnvelopeBody).data as { displayOrder: number }).displayOrder).toBe(
      5
    );
  });

  it('hides the study list behind authentication, enrollment and publication', async () => {
    await request(server()).get(`/api/v1/lessons/${lessonId}/vocabulary`).expect(401);

    let response = await request(server())
      .get(`/api/v1/lessons/${lessonId}/vocabulary`)
      .set(bearer(learnerToken))
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');

    await request(server())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .set(bearer(editorToken))
      .expect(201);

    await request(server())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .set(bearer(reviewerToken))
      .send({ decision: 'APPROVED' })
      .expect(201);

    await request(server())
      .post(`/api/v1/admin/courses/${courseId}/publish`)
      .set(bearer(adminToken))
      .expect(201);

    response = await request(server())
      .get(`/api/v1/lessons/${lessonId}/vocabulary`)
      .set(bearer(learnerToken))
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');

    response = await request(server())
      .get(`/api/v1/lessons/${lessonId}/vocabulary`)
      .set(bearer(strangerToken))
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');
  });

  it('freezes the links once the course is published', async () => {
    const attach = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/vocabulary`)
      .set(bearer(editorToken))
      .send({ vocabularyId: byeId })
      .expect(409);

    expect((attach.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    const detach = await request(server())
      .delete(`/api/v1/admin/lessons/${lessonId}/vocabulary/${byeId}`)
      .set(bearer(editorToken))
      .expect(409);

    expect((detach.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');
  });

  it('serves the ordered study list to an enrolled learner', async () => {
    const enroll = await request(server())
      .post(`/api/v1/courses/${courseId}/enroll`)
      .set(bearer(learnerToken))
      .expect(201);

    enrollmentId = ((enroll.body as EnvelopeBody).data as { enrollment: { id: string } }).enrollment
      .id;

    const response = await request(server())
      .get(`/api/v1/lessons/${lessonId}/vocabulary`)
      .set(bearer(learnerToken))
      .expect(200);

    const list = (response.body as EnvelopeBody).data as unknown as VocabularyListBody;

    expect(list.count).toBe(2);
    expect(list.access).toBe('full');
    expect(list.lesson.id).toBe(lessonId);
    expect(list.module.id).toBe(moduleId);
    expect(list.course).toEqual(expect.objectContaining({ id: courseId, status: 'PUBLISHED' }));
    expect(list.items.map((item) => [item.displayOrder, item.term])).toEqual([
      [1, 'bye'],
      [5, 'hello'],
    ]);
    expect(list.items[1]?.translations).toEqual([
      { languageCode: 'vi', translation: 'hello (vi)', notes: null },
    ]);
    expect(JSON.stringify(list)).not.toContain('retired');

    const stored = await prisma.enrollment.findUniqueOrThrow({
      where: { id: enrollmentId },
      select: { lastAccessedAt: true },
    });

    expect(stored.lastAccessedAt).not.toBeNull();
  });

  it('filters inactive vocabulary out of the study list', async () => {
    await prisma.lessonVocabulary.create({
      data: { lessonId, vocabularyId: retiredId, displayOrder: 9 },
    });

    const response = await request(server())
      .get(`/api/v1/lessons/${lessonId}/vocabulary`)
      .set(bearer(learnerToken))
      .expect(200);

    const list = (response.body as EnvelopeBody).data as unknown as VocabularyListBody;

    expect(list.count).toBe(2);
    expect(list.items.map((item) => item.term)).toEqual(['bye', 'hello']);
    expect(JSON.stringify(list)).not.toContain('retired');
  });

  it('keeps unpublished lessons out of the study list', async () => {
    const hidden = await prisma.lesson.create({
      data: {
        moduleId,
        title: 'Hidden vocabulary lesson',
        slug: `p405-hidden-${randomUUID()}`,
        contentBlocks: [{ type: 'paragraph', text: 'Hidden' }],
        displayOrder: 2,
        isPublished: false,
      },
      select: { id: true },
    });

    hiddenLessonId = hidden.id;

    await prisma.lessonVocabulary.create({
      data: { lessonId: hiddenLessonId, vocabularyId: helloId, displayOrder: 0 },
    });

    const response = await request(server())
      .get(`/api/v1/lessons/${hiddenLessonId}/vocabulary`)
      .set(bearer(learnerToken))
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');

    await request(server())
      .get('/api/v1/lessons/not-a-uuid/vocabulary')
      .set(bearer(learnerToken))
      .expect(400);
  });
});
