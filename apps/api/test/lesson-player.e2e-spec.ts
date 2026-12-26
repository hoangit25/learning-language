import { randomUUID } from 'node:crypto';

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

interface LessonPlayerBody {
  lesson: { id: string; title: string; version: number };
  content: { version: number; source: string; blocks: Array<{ text?: string }> };
  course: { id: string; status: string };
  module: { id: string; title: string };
  access: string;
}

const languageCode = 'xx-p404';
const password = 'mật khẩu rất dài và an toàn';

describe('Lesson player E2E (real database)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let languageId = '';
  let freeCourseId = '';
  let paidCourseId = '';
  let lessonId = '';
  let hiddenLessonId = '';
  let draftLessonId = '';
  let enrollmentId = '';

  const createdEmails: string[] = [];
  let learnerToken = '';
  let strangerToken = '';

  async function register(email: string, displayName: string): Promise<string> {
    createdEmails.push(email);

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password, displayName })
      .expect(201);

    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);

    return String((login.body as { data: { accessToken: string } }).data.accessToken);
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();

    prisma = new PrismaClient();

    const language = await prisma.language.create({
      data: {
        code: languageCode,
        name: 'Player language',
        nativeName: 'Player',
        displayOrder: 100,
      },
      select: { id: true },
    });

    languageId = language.id;

    const publishedAt = new Date('2026-12-24T09:00:00.000Z');

    const freeCourse = await prisma.course.create({
      data: {
        languageId,
        title: 'Free player course',
        slug: 'p404-free',
        description: 'Free course',
        status: 'PUBLISHED',
        isFree: true,
        priceVnd: 0,
        learningObjectives: ['Objective'],
        publishedAt,
      },
      select: { id: true },
    });

    freeCourseId = freeCourse.id;

    const moduleRow = await prisma.courseModule.create({
      data: { courseId: freeCourseId, title: 'Module one', displayOrder: 1, isPublished: true },
      select: { id: true },
    });

    const draftModule = await prisma.courseModule.create({
      data: { courseId: freeCourseId, title: 'Hidden module', displayOrder: 2, isPublished: false },
      select: { id: true },
    });

    const lesson = await prisma.lesson.create({
      data: {
        moduleId: moduleRow.id,
        title: 'Snapshot lesson',
        slug: 'p404-lesson',
        summary: 'Lesson summary',
        contentBlocks: [{ type: 'paragraph', text: 'Live body' }],
        estimatedMinutes: 12,
        displayOrder: 1,
        isPublished: true,
        version: 2,
      },
      select: { id: true },
    });

    lessonId = lesson.id;

    await prisma.lessonVersion.createMany({
      data: [1, 2].map((version) => ({
        lessonId,
        version,
        title: 'Snapshot lesson',
        summary: 'Lesson summary',
        contentBlocks: [{ type: 'paragraph', text: `Snapshot body v${version}` }],
        estimatedMinutes: 12,
        publishedAt,
      })),
    });

    const hidden = await prisma.lesson.create({
      data: {
        moduleId: moduleRow.id,
        title: 'Unpublished lesson',
        slug: 'p404-hidden',
        contentBlocks: [{ type: 'paragraph', text: 'Hidden body' }],
        displayOrder: 2,
        isPublished: false,
      },
      select: { id: true },
    });

    hiddenLessonId = hidden.id;

    const draftLesson = await prisma.lesson.create({
      data: {
        moduleId: draftModule.id,
        title: 'Lesson in unpublished module',
        slug: 'p404-draft-module',
        contentBlocks: [{ type: 'paragraph', text: 'Draft module body' }],
        displayOrder: 1,
        isPublished: true,
      },
      select: { id: true },
    });

    draftLessonId = draftLesson.id;

    const paidCourse = await prisma.course.create({
      data: {
        languageId,
        title: 'Paid player course',
        slug: 'p404-paid',
        description: 'Paid course',
        status: 'PUBLISHED',
        isFree: false,
        priceVnd: 499000,
        learningObjectives: ['Objective'],
        publishedAt,
      },
      select: { id: true },
    });

    paidCourseId = paidCourse.id;

    const paidModule = await prisma.courseModule.create({
      data: { courseId: paidCourseId, title: 'Paid module', displayOrder: 1, isPublished: true },
      select: { id: true },
    });

    await prisma.lesson.create({
      data: {
        moduleId: paidModule.id,
        title: 'Paid lesson',
        slug: 'p404-paid-lesson',
        contentBlocks: [{ type: 'paragraph', text: 'Paid body' }],
        displayOrder: 1,
        isPublished: true,
      },
    });

    learnerToken = await register(`p404.learner.${randomUUID()}@example.com`, 'Learner P404');
    strangerToken = await register(`p404.stranger.${randomUUID()}@example.com`, 'Stranger P404');
  });

  afterAll(async () => {
    const users = await prisma.user.findMany({
      where: { email: { in: createdEmails } },
      select: { id: true },
    });
    const userIds = users.map((user) => user.id);

    await prisma.enrollment.deleteMany({ where: { userId: { in: userIds } } });

    const modules = await prisma.courseModule.findMany({
      where: { course: { languageId } },
      select: { id: true },
    });
    const moduleIds = modules.map((module) => module.id);
    const lessons = await prisma.lesson.findMany({
      where: { moduleId: { in: moduleIds } },
      select: { id: true },
    });
    const lessonIds = lessons.map((lesson) => lesson.id);

    await prisma.exercise.deleteMany({ where: { lessonId: { in: lessonIds } } });
    await prisma.lessonVersion.deleteMany({ where: { lessonId: { in: lessonIds } } });
    await prisma.lesson.deleteMany({ where: { id: { in: lessonIds } } });
    await prisma.courseModule.deleteMany({ where: { id: { in: moduleIds } } });
    await prisma.course.deleteMany({ where: { languageId } });
    await prisma.language.delete({ where: { id: languageId } });
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('requires authentication', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/lessons/${lessonId}`)
      .expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe('AUTHENTICATION_REQUIRED');
  });

  it('refuses lesson content before the learner enrolls', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/lessons/${lessonId}`)
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');
  });

  it('serves the immutable snapshot to an enrolled learner and stamps the access time', async () => {
    const enroll = await request(app.getHttpServer())
      .post(`/api/v1/courses/${freeCourseId}/enroll`)
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(201);

    enrollmentId = ((enroll.body as EnvelopeBody).data as { enrollment: { id: string } }).enrollment
      .id;

    const response = await request(app.getHttpServer())
      .get(`/api/v1/lessons/${lessonId}`)
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(200);

    const body = response.body as EnvelopeBody;
    const player = body.data as LessonPlayerBody;

    expect(player.lesson).toEqual(
      expect.objectContaining({ id: lessonId, title: 'Snapshot lesson', version: 2 })
    );
    expect(player.content).toEqual(expect.objectContaining({ version: 2, source: 'snapshot' }));
    expect(player.content.blocks).toEqual([{ type: 'paragraph', text: 'Snapshot body v2' }]);
    expect(JSON.stringify(body)).not.toContain('Live body');
    expect(player.course.status).toBe('PUBLISHED');
    expect(player.module.title).toBe('Module one');
    expect(player.access).toBe('full');

    const stored = await prisma.enrollment.findUniqueOrThrow({
      where: { id: enrollmentId },
      select: { lastAccessedAt: true },
    });

    expect(stored.lastAccessedAt).not.toBeNull();
  });

  it('keeps other learners out even when they are enrolled elsewhere', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/lessons/${lessonId}`)
      .set('authorization', `Bearer ${strangerToken}`)
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');
  });

  it('keeps paid lesson content behind the paywall even after enrolling', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/courses/${paidCourseId}/enroll`)
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(201);

    const paidLesson = await prisma.lesson.findFirstOrThrow({
      where: { module: { courseId: paidCourseId } },
      select: { id: true },
    });

    const response = await request(app.getHttpServer())
      .get(`/api/v1/lessons/${paidLesson.id}`)
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');
  });

  it('hides unpublished lessons, unpublished modules and unknown ids behind the same 404', async () => {
    for (const id of [hiddenLessonId, draftLessonId, '00000000-0000-4000-8000-000000000000']) {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/lessons/${id}`)
        .set('authorization', `Bearer ${learnerToken}`)
        .expect(404);

      expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');
    }
  });

  it('rejects a malformed lesson id', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/lessons/not-a-uuid')
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe('VALIDATION_ERROR');
  });
});
