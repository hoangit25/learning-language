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
  meta: { pagination?: Record<string, number> };
}

interface EnrollmentPayload {
  enrollment: { id: string; status: string; course: { id: string; isFree: boolean } };
  access: string;
  created: boolean;
}

const languageCode = 'xx-p403';
const password = 'mật khẩu rất dài và an toàn';

describe('Enrollment E2E (real database)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let languageId = '';
  let freeCourseId = '';
  let paidCourseId = '';
  let draftCourseId = '';
  let archivedCourseId = '';

  const createdEmails: string[] = [];
  let learnerToken = '';
  let otherToken = '';
  let learnerId = '';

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
        name: 'Enrollment language',
        nativeName: 'Enrollment',
        displayOrder: 99,
      },
      select: { id: true },
    });

    languageId = language.id;

    const free = await prisma.course.create({
      data: {
        languageId,
        title: 'Free enrollment course',
        slug: 'p403-free',
        description: 'Free course',
        status: 'PUBLISHED',
        isFree: true,
        priceVnd: 0,
        learningObjectives: ['Objective'],
        publishedAt: new Date('2026-12-23T09:00:00.000Z'),
      },
      select: { id: true },
    });

    freeCourseId = free.id;

    const paid = await prisma.course.create({
      data: {
        languageId,
        title: 'Paid enrollment course',
        slug: 'p403-paid',
        description: 'Paid course',
        status: 'PUBLISHED',
        isFree: false,
        priceVnd: 399000,
        learningObjectives: ['Objective'],
        publishedAt: new Date('2026-12-23T10:00:00.000Z'),
      },
      select: { id: true },
    });

    paidCourseId = paid.id;

    const draft = await prisma.course.create({
      data: {
        languageId,
        title: 'Draft enrollment course',
        slug: 'p403-draft',
        description: 'Draft course',
        status: 'DRAFT',
        isFree: true,
        priceVnd: 0,
        learningObjectives: ['Objective'],
      },
      select: { id: true },
    });

    draftCourseId = draft.id;

    const archived = await prisma.course.create({
      data: {
        languageId,
        title: 'Archived enrollment course',
        slug: 'p403-archived',
        description: 'Archived course',
        status: 'ARCHIVED',
        isFree: true,
        priceVnd: 0,
        learningObjectives: ['Objective'],
        publishedAt: new Date('2026-12-23T11:00:00.000Z'),
      },
      select: { id: true },
    });

    archivedCourseId = archived.id;

    learnerToken = await register(`p403.learner.${randomUUID()}@example.com`, 'Learner P403');
    otherToken = await register(`p403.other.${randomUUID()}@example.com`, 'Other P403');

    const learner = await prisma.user.findFirstOrThrow({
      where: { email: createdEmails[0] },
      select: { id: true },
    });

    learnerId = learner.id;
  });

  afterAll(async () => {
    await prisma.enrollment.deleteMany({ where: { userId: { in: await userIds() } } });
    await prisma.course.deleteMany({ where: { languageId } });
    await prisma.language.delete({ where: { id: languageId } });
    await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    await prisma.$disconnect();
    await app.close();
  });

  function userIds(): Promise<string[]> {
    return prisma.user
      .findMany({ where: { email: { in: createdEmails } }, select: { id: true } })
      .then((rows) => rows.map((row) => row.id));
  }

  it('requires authentication on both enrollment endpoints', async () => {
    let response = await request(app.getHttpServer())
      .post(`/api/v1/courses/${freeCourseId}/enroll`)
      .expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe('AUTHENTICATION_REQUIRED');

    response = await request(app.getHttpServer()).get('/api/v1/me/enrollments').expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe('AUTHENTICATION_REQUIRED');
  });

  it('enrolls in a free course with full access and stays idempotent', async () => {
    const first = await request(app.getHttpServer())
      .post(`/api/v1/courses/${freeCourseId}/enroll`)
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(201);

    const payload = (first.body as EnvelopeBody).data as EnrollmentPayload;

    expect(payload).toEqual(
      expect.objectContaining({ access: 'full', created: true, enrollment: expect.any(Object) })
    );
    expect(payload.enrollment.course.id).toBe(freeCourseId);
    expect(payload.enrollment.course.isFree).toBe(true);

    const stored = await prisma.enrollment.count({
      where: { userId: learnerId, courseId: freeCourseId },
    });
    expect(stored).toBe(1);

    const repeat = await request(app.getHttpServer())
      .post(`/api/v1/courses/${freeCourseId}/enroll`)
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(201);

    const repeated = (repeat.body as EnvelopeBody).data as EnrollmentPayload;

    expect(repeated.created).toBe(false);
    expect(repeated.enrollment.id).toBe(payload.enrollment.id);
    expect(
      await prisma.enrollment.count({ where: { userId: learnerId, courseId: freeCourseId } })
    ).toBe(1);
  });

  it('enrolls in a paid course but keeps it behind the paywall', async () => {
    const response = await request(app.getHttpServer())
      .post(`/api/v1/courses/${paidCourseId}/enroll`)
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(201);

    const payload = (response.body as EnvelopeBody).data as EnrollmentPayload;

    expect(payload.access).toBe('payment_required');
    expect(payload.created).toBe(true);
  });

  it('lists only the caller enrollments, newest first', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/me/enrollments?pageSize=10')
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(200);

    const body = response.body as EnvelopeBody;
    const items = body.data as Array<{ id: string; access: string; course: { id: string } }>;

    expect(items).toHaveLength(2);
    expect(items[0]).toEqual(
      expect.objectContaining({
        access: 'payment_required',
        course: expect.objectContaining({ id: paidCourseId }),
      })
    );
    expect(items[1]).toEqual(
      expect.objectContaining({
        access: 'full',
        course: expect.objectContaining({ id: freeCourseId }),
      })
    );
    expect(body.meta.pagination).toEqual({ page: 1, pageSize: 10, total: 2, totalPages: 1 });

    const other = await request(app.getHttpServer())
      .get('/api/v1/me/enrollments')
      .set('authorization', `Bearer ${otherToken}`)
      .expect(200);

    expect((other.body as EnvelopeBody).data).toEqual([]);
    expect((other.body as EnvelopeBody).meta.pagination).toEqual({
      page: 1,
      pageSize: 20,
      total: 0,
      totalPages: 0,
    });
  });

  it('refuses draft, archived and unknown courses', async () => {
    const draft = await request(app.getHttpServer())
      .post(`/api/v1/courses/${draftCourseId}/enroll`)
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(404);

    expect((draft.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');

    const archived = await request(app.getHttpServer())
      .post(`/api/v1/courses/${archivedCourseId}/enroll`)
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(409);

    expect((archived.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    const unknown = await request(app.getHttpServer())
      .post('/api/v1/courses/00000000-0000-4000-8000-000000000000/enroll')
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(404);

    expect((unknown.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');
    expect(await prisma.enrollment.count({ where: { userId: learnerId } })).toBe(2);
  });

  it('rejects a malformed course id and unknown query parameters', async () => {
    let response = await request(app.getHttpServer())
      .post('/api/v1/courses/not-a-uuid/enroll')
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe('VALIDATION_ERROR');

    response = await request(app.getHttpServer())
      .get('/api/v1/me/enrollments?status=ACTIVE')
      .set('authorization', `Bearer ${learnerToken}`)
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe('VALIDATION_ERROR');
  });
});
