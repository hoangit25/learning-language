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

describe('Lesson management E2E (real database and guards)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  const editorEmail = `e2e.lessons.editor.${randomUUID()}@example.com`;
  const studentEmail = `e2e.lessons.student.${randomUUID()}@example.com`;
  const courseSlug = `e2e-lesson-course-${randomUUID()}`;
  const lessonSlug = `e2e-lesson-${randomUUID()}`;

  let editorToken = '';
  let studentToken = '';
  let courseId = '';
  let moduleId = '';
  let lessonId = '';

  async function registerAndLogin(email: string): Promise<{ id: string; token: string }> {
    const registration = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password, displayName: 'E2E Lessons' })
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

    const course = await prisma.course.create({
      data: {
        languageId: english.id,
        title: 'E2E Lesson Course',
        slug: courseSlug,
        description: 'Course used by the lesson e2e suite',
        learningObjectives: ['Objective'],
      },
      select: { id: true },
    });

    courseId = course.id;

    const courseModule = await prisma.courseModule.create({
      data: { courseId, title: 'Module 1', displayOrder: 1 },
      select: { id: true },
    });

    moduleId = courseModule.id;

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
    await prisma.lesson.deleteMany({ where: { moduleId } });
    await prisma.courseModule.deleteMany({ where: { id: moduleId } });
    await prisma.course.deleteMany({ where: { id: courseId } });
    await prisma.user.deleteMany({ where: { email: { in: [editorEmail, studentEmail] } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('creates a lesson with the approved block format', async () => {
    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        title: '  Greeting basics  ',
        slug: lessonSlug,
        summary: 'Say hello',
        estimatedMinutes: 15,
        displayOrder: 1,
        contentBlocks: [
          { type: 'heading', text: 'Greetings' },
          { type: 'paragraph', text: 'Xin chào **bạn**' },
          { type: 'list', ordered: false, items: ['hello', 'hi'] },
          { type: 'image', url: 'https://cdn.example.com/hello.png', alt: 'Hello' },
        ],
      })
      .expect(201);

    const lesson = (response.body as EnvelopeBody).data as Record<string, unknown>;

    lessonId = String(lesson.id);
    expect(lesson.title).toBe('Greeting basics');
    expect(lesson.contentVersion).toBe(1);
    expect(lesson.contentBlocks).toEqual([
      { type: 'heading', text: 'Greetings' },
      { type: 'paragraph', text: 'Xin chào **bạn**' },
      { type: 'list', ordered: false, items: ['hello', 'hi'] },
      { type: 'image', url: 'https://cdn.example.com/hello.png', alt: 'Hello' },
    ]);
  });

  it('updates lesson metadata and blocks', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/lessons/${lessonId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        title: 'Greeting basics v2',
        contentBlocks: [{ type: 'note', text: 'Remember the tones' }],
      })
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual(
      expect.objectContaining({
        title: 'Greeting basics v2',
        contentBlocks: [{ type: 'note', text: 'Remember the tones' }],
      })
    );
  });

  it('rejects invalid blocks, duplicate slugs and unknown modules', async () => {
    let response = await request(app.getHttpServer())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        title: 'Bad lesson',
        slug: `${lessonSlug}-bad`,
        contentBlocks: [{ type: 'video', url: 'https://example.com/v.mp4' }],
      })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe(
      'contentBlocks[0].type'
    );

    response = await request(app.getHttpServer())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        title: 'Duplicate lesson',
        slug: lessonSlug,
        contentBlocks: [{ type: 'paragraph', text: 'Duplicate' }],
      })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    response = await request(app.getHttpServer())
      .post('/api/v1/admin/modules/99999999-9999-4999-8999-999999999999/lessons')
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        title: 'Missing module',
        slug: `${lessonSlug}-missing`,
        contentBlocks: [{ type: 'paragraph', text: 'x' }],
      })
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');
  });

  it('enforces authentication and content permissions', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .send({
        title: 'No auth',
        slug: `${lessonSlug}-noauth`,
        contentBlocks: [{ type: 'paragraph', text: 'x' }],
      })
      .expect(401);

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .set('authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Student lesson',
        slug: `${lessonSlug}-student`,
        contentBlocks: [{ type: 'paragraph', text: 'x' }],
      })
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');
  });

  it('freezes lessons once the course leaves DRAFT', async () => {
    await prisma.course.update({ where: { id: courseId }, data: { status: 'PUBLISHED' } });

    let response = await request(app.getHttpServer())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        title: 'Late lesson',
        slug: `${lessonSlug}-late`,
        contentBlocks: [{ type: 'paragraph', text: 'x' }],
      })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/lessons/${lessonId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: 'Late edit' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    // DEC-024: archived courses behave like published ones for authoring.
    await prisma.course.update({ where: { id: courseId }, data: { status: 'ARCHIVED' } });

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/lessons/${lessonId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: 'Archived edit' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');
  });
});
