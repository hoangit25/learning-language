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

describe('Course management E2E (real database and guards)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  const editorEmail = `e2e.courses.editor.${randomUUID()}@example.com`;
  const studentEmail = `e2e.courses.student.${randomUUID()}@example.com`;
  const slug = `e2e-course-${randomUUID()}`;

  let editorId = '';
  let editorToken = '';
  let studentToken = '';
  let englishId = '';
  let categoryId = '';
  let cefrLevelId = '';
  let japaneseLevelId = '';
  let courseId = '';

  async function registerAndLogin(email: string): Promise<{ id: string; token: string }> {
    const registration = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password, displayName: 'E2E Courses' })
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

  function createBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      languageId: englishId,
      categoryId,
      levelId: cefrLevelId,
      title: 'E2E Beginner English',
      slug,
      description: 'An end-to-end course',
      isFree: false,
      priceVnd: 199000,
      learningObjectives: ['Greet people'],
      ...overrides,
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
    const japanese = await prisma.language.findUnique({
      where: { code: 'ja' },
      select: { id: true },
    });

    if (!english || !japanese) {
      throw new Error('Languages are not seeded');
    }

    englishId = english.id;

    const category = await prisma.courseCategory.findFirst({
      where: { languageId: englishId, slug: 'general-english' },
      select: { id: true },
    });
    const level = await prisma.proficiencyLevel.findFirst({
      where: {
        code: 'A1',
        frameworkVersion: { framework: { languageId: englishId } },
      },
      select: { id: true },
    });
    const japaneseLevel = await prisma.proficiencyLevel.findFirst({
      where: {
        code: 'N5',
        frameworkVersion: { framework: { languageId: japanese.id } },
      },
      select: { id: true },
    });

    if (!category || !level || !japaneseLevel) {
      throw new Error('Catalogue references are not seeded');
    }

    categoryId = category.id;
    cefrLevelId = level.id;
    japaneseLevelId = japaneseLevel.id;

    const editor = await registerAndLogin(editorEmail);
    editorId = editor.id;
    editorToken = editor.token;

    const role = await prisma.role.findUnique({
      where: { name: 'CONTENT_EDITOR' },
      select: { id: true },
    });

    if (!role) {
      throw new Error('CONTENT_EDITOR role is not seeded');
    }

    await prisma.userRole.create({ data: { userId: editorId, roleId: role.id } });

    studentToken = (await registerAndLogin(studentEmail)).token;
  });

  afterAll(async () => {
    await prisma.course.deleteMany({ where: { slug } });
    await prisma.user.deleteMany({ where: { email: { in: [editorEmail, studentEmail] } } });
    await prisma.$disconnect();
    await app.close();
  });

  it('creates a DRAFT course for an editor', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/courses')
      .set('authorization', `Bearer ${editorToken}`)
      .send(createBody())
      .expect(201);

    const course = (response.body as EnvelopeBody).data as Record<string, unknown>;

    courseId = String(course.id);
    expect(course.status).toBe('DRAFT');
    expect(course.version).toBe(1);
    expect(course.priceVnd).toBe(199000);
    expect(course.learningObjectives).toEqual(['Greet people']);
  });

  it('rejects a duplicate slug with RESOURCE_CONFLICT', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/courses')
      .set('authorization', `Bearer ${editorToken}`)
      .send(createBody({ title: 'Duplicate' }))
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');
  });

  it('rejects a level from another language and inconsistent pricing', async () => {
    let response = await request(app.getHttpServer())
      .post('/api/v1/admin/courses')
      .set('authorization', `Bearer ${editorToken}`)
      .send(createBody({ slug: `${slug}-level`, levelId: japaneseLevelId }))
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe('levelId');

    response = await request(app.getHttpServer())
      .post('/api/v1/admin/courses')
      .set('authorization', `Bearer ${editorToken}`)
      .send(createBody({ slug: `${slug}-price`, isFree: true }))
      .expect(400);

    expect((response.body as EnvelopeBody).error?.details?.[0]?.field).toBe('priceVnd');
  });

  it('enforces authentication and the course.create permission', async () => {
    await request(app.getHttpServer()).post('/api/v1/admin/courses').send(createBody()).expect(401);

    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/courses')
      .set('authorization', `Bearer ${studentToken}`)
      .send(createBody())
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');
  });

  it('updates a DRAFT course but refuses published and archived ones', async () => {
    const updated = await request(app.getHttpServer())
      .patch(`/api/v1/admin/courses/${courseId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: 'E2E Beginner English v2' })
      .expect(200);

    expect((updated.body as EnvelopeBody).data?.title).toBe('E2E Beginner English v2');

    await prisma.course.update({ where: { id: courseId }, data: { status: 'PUBLISHED' } });

    let response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/courses/${courseId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: 'Should fail' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    // DEC-024: archived courses are hidden and refuse new enrollments, while existing
    // enrollments keep learning; authoring through this endpoint is refused.
    await prisma.course.update({ where: { id: courseId }, data: { status: 'ARCHIVED' } });

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/courses/${courseId}`)
      .set('authorization', `Bearer ${editorToken}`)
      .send({ title: 'Archived edit' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');
  });
});
