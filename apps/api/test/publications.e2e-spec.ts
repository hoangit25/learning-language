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
  error: { code: string } | null;
  meta: { pagination?: Record<string, number> };
}

const password = 'mật khẩu rất dài và an toàn';

describe('Publishing and version history E2E', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  const editorEmail = `e2e.pub.editor.${randomUUID()}@example.com`;
  const reviewerEmail = `e2e.pub.reviewer.${randomUUID()}@example.com`;
  const adminEmail = `e2e.pub.admin.${randomUUID()}@example.com`;

  const courseIds: string[] = [];
  const lessonIds: string[] = [];
  const moduleIds: string[] = [];

  let editorToken = '';
  let reviewerToken = '';
  let adminToken = '';
  let englishId = '';

  async function register(email: string): Promise<string> {
    const registration = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password, displayName: 'E2E Publish' })
      .expect(201);

    const user = (registration.body as { data: { user: { id: string } } }).data.user;
    const role = await prisma.role.findUnique({
      where: {
        name: email.includes('editor')
          ? 'CONTENT_EDITOR'
          : email.includes('reviewer')
            ? 'CONTENT_REVIEWER'
            : 'ADMIN',
      },
      select: { id: true },
    });

    await prisma.userRole.create({ data: { userId: user.id, roleId: role!.id } });

    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);

    return (login.body as { data: { accessToken: string } }).data.accessToken;
  }

  async function createCourse(title: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/courses')
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        languageId: englishId,
        title,
        slug: `e2e-pub-${randomUUID()}`,
        description: 'Publishing workflow course',
        isFree: true,
        priceVnd: 0,
        learningObjectives: ['Objective'],
      })
      .expect(201);

    const id = String((response.body as EnvelopeBody).data?.id);
    courseIds.push(id);

    return id;
  }

  async function approve(courseId: string): Promise<void> {
    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .set('authorization', `Bearer ${editorToken}`)
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .set('authorization', `Bearer ${reviewerToken}`)
      .send({ decision: 'APPROVED' })
      .expect(201);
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
    editorToken = await register(editorEmail);
    reviewerToken = await register(reviewerEmail);
    adminToken = await register(adminEmail);
  });

  afterAll(async () => {
    await prisma.lessonVersion.deleteMany({ where: { lessonId: { in: lessonIds } } });
    await prisma.publicationHistory.deleteMany({ where: { courseId: { in: courseIds } } });
    await prisma.contentReview.deleteMany({ where: { courseId: { in: courseIds } } });
    await prisma.exercise.deleteMany({ where: { lessonId: { in: lessonIds } } });
    await prisma.lesson.deleteMany({ where: { id: { in: lessonIds } } });
    await prisma.courseModule.deleteMany({ where: { id: { in: moduleIds } } });
    await prisma.course.deleteMany({ where: { id: { in: courseIds } } });
    await prisma.user.deleteMany({
      where: { email: { in: [editorEmail, reviewerEmail, adminEmail] } },
    });
    await prisma.$disconnect();
    await app.close();
  });

  async function addContent(courseId: string): Promise<{ lessonId: string }> {
    const courseModule = await prisma.courseModule.create({
      data: { courseId, title: `Module ${randomUUID()}`, displayOrder: 1 },
      select: { id: true },
    });
    moduleIds.push(courseModule.id);

    const lesson = await prisma.lesson.create({
      data: {
        moduleId: courseModule.id,
        title: 'Lesson 1',
        slug: `e2e-pub-lesson-${randomUUID()}`,
        summary: 'Snapshot me',
        contentBlocks: [{ type: 'paragraph', text: 'Hello' }],
        estimatedMinutes: 15,
      },
      select: { id: true },
    });
    lessonIds.push(lesson.id);

    await prisma.exercise.create({
      data: {
        lessonId: lesson.id,
        type: 'TRUE_FALSE',
        prompt: 'The sky is blue',
        correctAnswer: { value: true },
      },
    });

    return { lessonId: lesson.id };
  }

  it('publishes an approved course and snapshots its content (DEC-028)', async () => {
    const courseId = await createCourse('E2E Publish Flow');
    const { lessonId } = await addContent(courseId);
    await approve(courseId);

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/publish`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(201);

    const published = (response.body as EnvelopeBody).data as Record<string, unknown>;
    expect(published.status).toBe('PUBLISHED');
    expect(published.version).toBe(1);
    expect(typeof published.publishedAt).toBe('string');

    const [snapshots, history, lesson, modules, exercises] = await Promise.all([
      prisma.lessonVersion.findMany({ where: { lessonId } }),
      prisma.publicationHistory.findMany({ where: { courseId } }),
      prisma.lesson.findUnique({
        where: { id: lessonId },
        select: { isPublished: true, version: true },
      }),
      prisma.courseModule.findMany({ where: { courseId }, select: { isPublished: true } }),
      prisma.exercise.findMany({ where: { lessonId }, select: { isPublished: true } }),
    ]);

    expect(snapshots).toHaveLength(1);
    expect(snapshots[0].version).toBe(1);
    expect(snapshots[0].summary).toBe('Snapshot me');
    expect(snapshots[0].estimatedMinutes).toBe(15);
    expect(snapshots[0].contentBlocks).toEqual([{ type: 'paragraph', text: 'Hello' }]);

    expect(history).toHaveLength(1);
    expect(history[0].version).toBe(1);

    expect(lesson).toEqual({ isPublished: true, version: 1 });
    expect(modules.every((row) => row.isPublished)).toBe(true);
    expect(exercises.every((row) => row.isPublished)).toBe(true);
  });

  it('refuses to publish a course that is not APPROVED', async () => {
    const courseId = await createCourse('E2E Publish Draft');

    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/publish`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(409);

    await expect(prisma.publicationHistory.count({ where: { courseId } })).resolves.toBe(0);
  });

  it('requires the content.publish permission to publish', async () => {
    const courseId = await createCourse('E2E Publish Forbidden');
    await approve(courseId);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/publish`)
      .set('authorization', `Bearer ${editorToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/publish`)
      .expect(401);

    await expect(
      prisma.course.findUnique({ where: { id: courseId }, select: { status: true } })
    ).resolves.toEqual({ status: 'APPROVED' });
  });

  it('returns 404 for unknown courses and lists publication history', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${randomUUID()}/publish`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(404);

    const courseId = await createCourse('E2E Publish Listing');
    const { lessonId } = await addContent(courseId);
    await approve(courseId);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/publish`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(201);

    const publications = await request(app.getHttpServer())
      .get(`/api/v1/admin/courses/${courseId}/publications`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(200);

    const publicationsBody = publications.body as EnvelopeBody & {
      data: Array<Record<string, unknown>>;
    };
    expect(publicationsBody.data).toHaveLength(1);
    expect(publicationsBody.data[0].version).toBe(1);
    expect(publicationsBody.meta.pagination).toMatchObject({ page: 1, pageSize: 20, total: 1 });

    const versions = await request(app.getHttpServer())
      .get(`/api/v1/admin/lessons/${lessonId}/versions`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(200);

    const versionsBody = versions.body as EnvelopeBody & {
      data: Array<Record<string, unknown>>;
    };
    expect(versionsBody.data).toHaveLength(1);
    expect(versionsBody.data[0].version).toBe(1);
    expect(versionsBody.data[0].title).toBe('Lesson 1');

    await request(app.getHttpServer())
      .get(`/api/v1/admin/courses/${randomUUID()}/publications`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .get(`/api/v1/admin/lessons/${randomUUID()}/versions`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(404);
  });
});
