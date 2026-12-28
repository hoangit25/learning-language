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

interface GrammarListBody {
  lesson: { id: string; title: string; version: number };
  course: { id: string; status: string };
  module: { id: string; title: string };
  access: string;
  count: number;
  items: Array<{
    displayOrder: number;
    id: string;
    title: string;
    explanation: string;
    structure: string | null;
    examples: string[];
    exceptions: string | null;
  }>;
}

const password = 'mật khẩu rất dài và an toàn';

const bearer = (token: string): Record<string, string> => ({ authorization: `Bearer ${token}` });

/**
 * Lesson grammar suite (P4-06). Authoring runs through the guarded admin endpoints while the course is
 * DRAFT, the course is then reviewed and published, and the grammar study list is read by an enrolled
 * learner.
 */
describe('Lesson grammar E2E (P4-06)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  const editorEmail = `e2e.p406.editor.${randomUUID()}@example.com`;
  const reviewerEmail = `e2e.p406.reviewer.${randomUUID()}@example.com`;
  const adminEmail = `e2e.p406.admin.${randomUUID()}@example.com`;
  const learnerEmail = `e2e.p406.learner.${randomUUID()}@example.com`;
  const strangerEmail = `e2e.p406.stranger.${randomUUID()}@example.com`;
  const createdEmails = [editorEmail, reviewerEmail, adminEmail, learnerEmail, strangerEmail];

  let languageId = '';
  let otherLanguageId = '';
  let courseId = '';
  let moduleId = '';
  let lessonId = '';
  let presentId = '';
  let articlesId = '';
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
      .send({ email, password, displayName: 'E2E P406' })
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

  async function createGrammar(
    entryLanguageId: string,
    title: string,
    isActive = true
  ): Promise<string> {
    const row = await prisma.grammarPoint.create({
      data: {
        languageId: entryLanguageId,
        title,
        explanation: `${title} explanation`,
        structure: `${title} structure`,
        examples: [`${title} example`],
        exceptions: null,
        displayOrder: 1,
        isActive,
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
        code: 'xx-p406',
        name: 'Grammar language',
        nativeName: 'Grammar',
        displayOrder: 130,
      },
      select: { id: true },
    });
    languageId = language.id;

    const otherLanguage = await prisma.language.create({
      data: {
        code: 'xx-p406b',
        name: 'Other grammar language',
        nativeName: 'Other grammar',
        displayOrder: 131,
      },
      select: { id: true },
    });
    otherLanguageId = otherLanguage.id;

    presentId = await createGrammar(languageId, 'Present simple');
    articlesId = await createGrammar(languageId, 'Articles');
    retiredId = await createGrammar(languageId, 'Retired point', false);
    foreignId = await createGrammar(otherLanguageId, 'Foreign point');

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
        title: 'Grammar course',
        slug: `p406-course-${randomUUID()}`,
        description: 'Course used by the lesson grammar suite',
        isFree: true,
        priceVnd: 0,
        learningObjectives: ['Học ngữ pháp của bài'],
      })
      .expect(201);

    courseId = String(((course.body as EnvelopeBody).data as Record<string, unknown>).id);

    const moduleResponse = await request(server())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .set(bearer(editorToken))
      .send({ title: 'Grammar module', displayOrder: 1 })
      .expect(201);

    moduleId = String(((moduleResponse.body as EnvelopeBody).data as Record<string, unknown>).id);

    const lesson = await request(server())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .set(bearer(editorToken))
      .send({
        title: 'Grammar lesson',
        slug: 'p406-lesson',
        contentBlocks: [{ type: 'paragraph', text: 'Học ngữ pháp' }],
        estimatedMinutes: 12,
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
    await prisma.lessonGrammar.deleteMany({ where: { lesson: { module: { courseId } } } });
    await prisma.lessonVocabulary.deleteMany({ where: { lesson: { module: { courseId } } } });
    await prisma.contentReview.deleteMany({ where: { courseId } });
    await prisma.publicationHistory.deleteMany({ where: { courseId } });
    await prisma.lessonVersion.deleteMany({ where: { lesson: { module: { courseId } } } });
    await prisma.exercise.deleteMany({ where: { lesson: { module: { courseId } } } });
    await prisma.lesson.deleteMany({ where: { module: { courseId } } });
    await prisma.courseModule.deleteMany({ where: { courseId } });
    await prisma.course.delete({ where: { id: courseId } });
    await prisma.grammarPoint.deleteMany({
      where: { languageId: { in: [languageId, otherLanguageId] } },
    });
    await prisma.language.deleteMany({ where: { id: { in: [languageId, otherLanguageId] } } });
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('guards the authoring surface with permissions and validation', async () => {
    await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .send({ grammarPointId: presentId })
      .expect(401);

    let response = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .set(bearer(learnerToken))
      .send({ grammarPointId: presentId })
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');

    response = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .set(bearer(editorToken))
      .send({ grammarPointId: 'not-a-uuid' })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe('VALIDATION_ERROR');

    await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .set(bearer(editorToken))
      .send({ grammarPointId: presentId, displayOrder: -1 })
      .expect(400);

    await request(server())
      .post('/api/v1/admin/lessons/00000000-0000-4000-8000-000000000000/grammar')
      .set(bearer(editorToken))
      .send({ grammarPointId: presentId })
      .expect(404);

    await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .set(bearer(editorToken))
      .send({ grammarPointId: '00000000-0000-4000-8000-000000000000' })
      .expect(404);
  });

  it('rejects inactive grammar and points of another language', async () => {
    let response = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .set(bearer(editorToken))
      .send({ grammarPointId: retiredId })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe('grammarPointId');
    expect((response.body as EnvelopeBody).error?.details?.[0]?.message).toContain('ngừng sử dụng');

    response = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .set(bearer(editorToken))
      .send({ grammarPointId: foreignId })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.message).toContain('ngôn ngữ');
  });

  it('attaches points in order, refuses duplicates and detaches on request', async () => {
    const first = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .set(bearer(editorToken))
      .send({ grammarPointId: presentId })
      .expect(201);

    expect(((first.body as EnvelopeBody).data as { displayOrder: number }).displayOrder).toBe(0);

    const second = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .set(bearer(editorToken))
      .send({ grammarPointId: articlesId })
      .expect(201);

    expect(((second.body as EnvelopeBody).data as { displayOrder: number }).displayOrder).toBe(1);

    const duplicate = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .set(bearer(editorToken))
      .send({ grammarPointId: presentId })
      .expect(409);

    expect((duplicate.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    await request(server())
      .delete(`/api/v1/admin/lessons/${lessonId}/grammar/${presentId}`)
      .set(bearer(editorToken))
      .expect(200);

    const missing = await request(server())
      .delete(`/api/v1/admin/lessons/${lessonId}/grammar/${presentId}`)
      .set(bearer(editorToken))
      .expect(404);

    expect((missing.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');

    const reattached = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .set(bearer(editorToken))
      .send({ grammarPointId: presentId, displayOrder: 5 })
      .expect(201);

    expect(((reattached.body as EnvelopeBody).data as { displayOrder: number }).displayOrder).toBe(
      5
    );
  });

  it('hides the study list behind authentication, enrollment and publication', async () => {
    await request(server()).get(`/api/v1/lessons/${lessonId}/grammar`).expect(401);

    let response = await request(server())
      .get(`/api/v1/lessons/${lessonId}/grammar`)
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
      .get(`/api/v1/lessons/${lessonId}/grammar`)
      .set(bearer(learnerToken))
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');

    response = await request(server())
      .get(`/api/v1/lessons/${lessonId}/grammar`)
      .set(bearer(strangerToken))
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');
  });

  it('freezes the links once the course is published', async () => {
    const attach = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/grammar`)
      .set(bearer(editorToken))
      .send({ grammarPointId: articlesId })
      .expect(409);

    expect((attach.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    const detach = await request(server())
      .delete(`/api/v1/admin/lessons/${lessonId}/grammar/${articlesId}`)
      .set(bearer(editorToken))
      .expect(409);

    expect((detach.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');
  });

  it('serves the ordered grammar list to an enrolled learner', async () => {
    const enroll = await request(server())
      .post(`/api/v1/courses/${courseId}/enroll`)
      .set(bearer(learnerToken))
      .expect(201);

    enrollmentId = ((enroll.body as EnvelopeBody).data as { enrollment: { id: string } }).enrollment
      .id;

    const response = await request(server())
      .get(`/api/v1/lessons/${lessonId}/grammar`)
      .set(bearer(learnerToken))
      .expect(200);

    const list = (response.body as EnvelopeBody).data as unknown as GrammarListBody;

    expect(list.count).toBe(2);
    expect(list.access).toBe('full');
    expect(list.lesson.id).toBe(lessonId);
    expect(list.module.id).toBe(moduleId);
    expect(list.course).toEqual(expect.objectContaining({ id: courseId, status: 'PUBLISHED' }));
    expect(list.items.map((item) => [item.displayOrder, item.title])).toEqual([
      [1, 'Articles'],
      [5, 'Present simple'],
    ]);
    expect(list.items[1]).toEqual(
      expect.objectContaining({
        explanation: 'Present simple explanation',
        structure: 'Present simple structure',
        examples: ['Present simple example'],
      })
    );

    const stored = await prisma.enrollment.findUniqueOrThrow({
      where: { id: enrollmentId },
      select: { lastAccessedAt: true },
    });

    expect(stored.lastAccessedAt).not.toBeNull();
  });

  it('filters inactive grammar out of the study list', async () => {
    await prisma.lessonGrammar.create({
      data: { lessonId, grammarPointId: retiredId, displayOrder: 9 },
    });

    const response = await request(server())
      .get(`/api/v1/lessons/${lessonId}/grammar`)
      .set(bearer(learnerToken))
      .expect(200);

    const list = (response.body as EnvelopeBody).data as unknown as GrammarListBody;

    expect(list.count).toBe(2);
    expect(list.items.map((item) => item.title)).toEqual(['Articles', 'Present simple']);
    expect(JSON.stringify(list)).not.toContain('Retired point');
  });

  it('keeps unpublished lessons out of the study list', async () => {
    const hidden = await prisma.lesson.create({
      data: {
        moduleId,
        title: 'Hidden grammar lesson',
        slug: `p406-hidden-${randomUUID()}`,
        contentBlocks: [{ type: 'paragraph', text: 'Hidden' }],
        displayOrder: 2,
        isPublished: false,
      },
      select: { id: true },
    });

    await prisma.lessonGrammar.create({
      data: { lessonId: hidden.id, grammarPointId: presentId, displayOrder: 0 },
    });

    const response = await request(server())
      .get(`/api/v1/lessons/${hidden.id}/grammar`)
      .set(bearer(learnerToken))
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');

    await request(server())
      .get('/api/v1/lessons/not-a-uuid/grammar')
      .set(bearer(learnerToken))
      .expect(400);
  });
});
