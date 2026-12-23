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
}

const password = 'mật khẩu rất dài và an toàn';

describe('Course module management E2E (real database and guards)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  const editorEmail = `e2e.modules.editor.${randomUUID()}@example.com`;
  const studentEmail = `e2e.modules.student.${randomUUID()}@example.com`;
  const slug = `e2e-module-course-${randomUUID()}`;

  let editorToken = '';
  let studentToken = '';
  let courseId = '';
  let moduleId = '';

  async function registerAndLogin(email: string): Promise<{ id: string; token: string }> {
    const registration = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password, displayName: 'E2E Modules' })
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
        title: 'E2E Module Course',
        slug,
        description: 'Course used by the module e2e suite',
        learningObjectives: ['Objective'],
      },
      select: { id: true },
    });

    courseId = course.id;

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
    await prisma.courseModule.deleteMany({ where: { courseId } });
    await prisma.course.deleteMany({ where: { id: courseId } });
    await prisma.user.deleteMany({ where: { email: { in: [editorEmail, studentEmail] } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('adds a module to a DRAFT course', async () => {
    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: '  Getting started  ', description: 'Intro', displayOrder: 1 })
      .expect(201);

    const courseModule = (response.body as EnvelopeBody).data as Record<string, unknown>;

    moduleId = String(courseModule.id);
    expect(courseModule.title).toBe('Getting started');
    expect(courseModule.displayOrder).toBe(1);
    expect(courseModule.isPublished).toBe(false);
  });

  it('updates the module while the course is DRAFT', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/modules/${moduleId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: 'Getting started v2', displayOrder: 2 })
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual(
      expect.objectContaining({ title: 'Getting started v2', displayOrder: 2 })
    );
  });

  it('validates payloads and unknown courses', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: '   ' })
      .expect(400);

    const missing = await request(app.getHttpServer())
      .post('/api/v1/admin/courses/99999999-9999-4999-8999-999999999999/modules')
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: 'Module' })
      .expect(404);

    expect((missing.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');
  });

  it('enforces authentication and the course.update permission', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .send({ title: 'Module' })
      .expect(401);

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .set('authorization', `Bearer ${studentToken}`)
      .send({ title: 'Module' })
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');
  });

  it('freezes modules once the course leaves DRAFT', async () => {
    await prisma.course.update({ where: { id: courseId }, data: { status: 'PUBLISHED' } });

    let response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: 'Late module' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/modules/${moduleId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: 'Late edit' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    // DEC-024: archived courses behave like published ones for authoring.
    await prisma.course.update({ where: { id: courseId }, data: { status: 'ARCHIVED' } });

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/modules/${moduleId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: 'Archived edit' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');
  });
});
