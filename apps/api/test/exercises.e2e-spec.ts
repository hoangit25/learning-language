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

describe('Exercise management E2E (real database and guards)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  const editorEmail = `e2e.exercises.editor.${randomUUID()}@example.com`;
  const studentEmail = `e2e.exercises.student.${randomUUID()}@example.com`;

  let editorToken = '';
  let studentToken = '';
  let courseId = '';
  let moduleId = '';
  let lessonId = '';
  let exerciseId = '';

  async function registerAndLogin(email: string): Promise<{ id: string; token: string }> {
    const registration = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password, displayName: 'E2E Exercises' })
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
        title: 'E2E Exercise Course',
        slug: `e2e-exercise-course-${randomUUID()}`,
        description: 'Course used by the exercise e2e suite',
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

    const lesson = await prisma.lesson.create({
      data: {
        moduleId,
        title: 'Lesson 1',
        slug: `e2e-exercise-lesson-${randomUUID()}`,
        contentBlocks: [{ type: 'paragraph', text: 'Hello' }],
      },
      select: { id: true },
    });
    lessonId = lesson.id;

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
    await prisma.exercise.deleteMany({ where: { lessonId } });
    await prisma.lesson.deleteMany({ where: { id: lessonId } });
    await prisma.courseModule.deleteMany({ where: { id: moduleId } });
    await prisma.course.deleteMany({ where: { id: courseId } });
    await prisma.user.deleteMany({ where: { email: { in: [editorEmail, studentEmail] } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('creates the three MVP exercise types', async () => {
    const mcq = await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        type: 'MULTIPLE_CHOICE',
        prompt: '  Which greeting is formal?  ',
        options: [
          { id: 'a', text: 'Hi', extra: 'dropped' },
          { id: 'b', text: 'Good morning' },
        ],
        correctAnswer: { optionId: 'b' },
        points: 2,
      })
      .expect(201);

    const mcqBody = (mcq.body as EnvelopeBody).data as Record<string, unknown>;
    exerciseId = String(mcqBody.id);
    expect(mcqBody.prompt).toBe('Which greeting is formal?');
    expect(mcqBody.options).toEqual([
      { id: 'a', text: 'Hi' },
      { id: 'b', text: 'Good morning' },
    ]);
    expect(mcqBody.correctAnswer).toEqual({ optionId: 'b' });
    expect(mcqBody.points).toBe(2);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ type: 'TRUE_FALSE', prompt: 'The sky is blue', correctAnswer: { value: true } })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        type: 'FILL_IN_BLANK',
        prompt: 'Say ___ to a friend',
        correctAnswer: { answers: ['hello', 'hi'] },
      })
      .expect(201);
  });

  it('rejects invalid answers, unsupported types and unknown lessons', async () => {
    let response = await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({
        type: 'MULTIPLE_CHOICE',
        prompt: 'Pick one',
        options: [
          { id: 'a', text: 'One' },
          { id: 'b', text: 'Two' },
        ],
        correctAnswer: { optionId: 'z' },
      })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe(
      'correctAnswer.optionId'
    );

    await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ type: 'WRITING', prompt: 'x', correctAnswer: {} })
      .expect(400);

    response = await request(app.getHttpServer())
      .post('/api/v1/admin/lessons/99999999-9999-4999-8999-999999999999/exercises')
      .set('authorization', `Bearer ${editorToken}`)
      .send({ type: 'TRUE_FALSE', prompt: 'x', correctAnswer: { value: true } })
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');
  });

  it('updates an exercise while the course is DRAFT', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/exercises/${exerciseId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ prompt: 'Which greeting is informal?', points: 3 })
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual(
      expect.objectContaining({ prompt: 'Which greeting is informal?', points: 3 })
    );
  });

  it('enforces authentication and content permissions', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .send({ type: 'TRUE_FALSE', prompt: 'x', correctAnswer: { value: true } })
      .expect(401);

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .set('authorization', `Bearer ${studentToken}`)
      .send({ type: 'TRUE_FALSE', prompt: 'x', correctAnswer: { value: true } })
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');
  });

  it('freezes exercises once the course leaves DRAFT', async () => {
    await prisma.course.update({ where: { id: courseId }, data: { status: 'PUBLISHED' } });

    let response = await request(app.getHttpServer())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ type: 'TRUE_FALSE', prompt: 'Late', correctAnswer: { value: true } })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/exercises/${exerciseId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ points: 4 })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    await prisma.course.update({ where: { id: courseId }, data: { status: 'ARCHIVED' } });

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/exercises/${exerciseId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ points: 4 })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');
  });
});
