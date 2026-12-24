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

describe('Content review workflow E2E (real database and guards)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  const editorEmail = `e2e.review.editor.${randomUUID()}@example.com`;
  const reviewerEmail = `e2e.review.reviewer.${randomUUID()}@example.com`;
  const adminEmail = `e2e.review.admin.${randomUUID()}@example.com`;

  let editorToken = '';
  let editorId = '';
  let reviewerToken = '';
  let adminToken = '';
  let englishId = '';
  const courseIds: string[] = [];

  async function registerAndLogin(email: string): Promise<{ id: string; token: string }> {
    const registration = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password, displayName: 'E2E Review' })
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

  async function assignRole(userId: string, roleName: string): Promise<void> {
    const role = await prisma.role.findUnique({
      where: { name: roleName },
      select: { id: true },
    });

    if (!role) {
      throw new Error(`${roleName} role is not seeded`);
    }

    await prisma.userRole.create({ data: { userId, roleId: role.id } });
  }

  async function createCourse(token: string, title: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/admin/courses')
      .set('authorization', `Bearer ${token}`)
      .send({
        languageId: englishId,
        title,
        slug: `e2e-review-${randomUUID()}`,
        description: 'Review workflow course',
        isFree: true,
        priceVnd: 0,
        learningObjectives: ['Objective'],
      })
      .expect(201);

    const id = String((response.body as EnvelopeBody).data?.id);
    courseIds.push(id);

    return id;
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
    editorId = editor.id;
    editorToken = editor.token;
    await assignRole(editorId, 'CONTENT_EDITOR');

    const reviewer = await registerAndLogin(reviewerEmail);
    reviewerToken = reviewer.token;
    await assignRole(reviewer.id, 'CONTENT_REVIEWER');

    const admin = await registerAndLogin(adminEmail);
    adminToken = admin.token;
    await assignRole(admin.id, 'ADMIN');
  });

  afterAll(async () => {
    await prisma.contentReview.deleteMany({ where: { courseId: { in: courseIds } } });
    await prisma.course.deleteMany({ where: { id: { in: courseIds } } });
    await prisma.user.deleteMany({
      where: { email: { in: [editorEmail, reviewerEmail, adminEmail] } },
    });
    await prisma.$disconnect();
    await app.close();
  });

  it('lets the author submit a DRAFT course and a reviewer approve it', async () => {
    const courseId = await createCourse(editorToken, 'E2E Review Approval');

    const submitted = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .set('authorization', `Bearer ${editorToken}`)
      .expect(201);

    const submittedCourse = (submitted.body as EnvelopeBody).data as Record<string, unknown>;
    expect(submittedCourse.status).toBe('IN_REVIEW');
    expect(submittedCourse.authorId).toBe(editorId);

    const approved = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .set('authorization', `Bearer ${reviewerToken}`)
      .send({ decision: 'APPROVED', comment: '  Looks good  ' })
      .expect(201);

    const approvedBody = approved.body as EnvelopeBody;
    expect(approvedBody.data?.course).toEqual(
      expect.objectContaining({ id: courseId, status: 'APPROVED' })
    );
    expect(approvedBody.data?.review).toEqual(
      expect.objectContaining({ decision: 'APPROVED', comment: 'Looks good' })
    );
  });

  it('rejects without a comment, then returns to DRAFT and can be resubmitted', async () => {
    const courseId = await createCourse(editorToken, 'E2E Review Rejection');

    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .set('authorization', `Bearer ${editorToken}`)
      .expect(201);

    const missingComment = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .set('authorization', `Bearer ${reviewerToken}`)
      .send({ decision: 'REJECTED' })
      .expect(400);

    expect((missingComment.body as EnvelopeBody).error?.details?.[0]?.field).toBe('comment');

    const rejected = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .set('authorization', `Bearer ${reviewerToken}`)
      .send({ decision: 'REJECTED', comment: 'Add learning objectives detail' })
      .expect(201);

    const rejectedBody = rejected.body as EnvelopeBody;
    expect(rejectedBody.data?.course).toEqual(
      expect.objectContaining({ id: courseId, status: 'DRAFT' })
    );
    expect(rejectedBody.data?.review).toEqual(
      expect.objectContaining({ decision: 'REJECTED', comment: 'Add learning objectives detail' })
    );

    const resubmitted = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .set('authorization', `Bearer ${editorToken}`)
      .expect(201);

    expect((resubmitted.body as EnvelopeBody).data).toEqual(
      expect.objectContaining({ status: 'IN_REVIEW' })
    );
  });

  it('blocks self-approval even for an administrator author', async () => {
    const courseId = await createCourse(adminToken, 'E2E Self Approval');

    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .set('authorization', `Bearer ${adminToken}`)
      .expect(201);

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .set('authorization', `Bearer ${adminToken}`)
      .send({ decision: 'APPROVED' })
      .expect(403);

    expect((response.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');
  });

  it('enforces permissions and statuses', async () => {
    const courseId = await createCourse(editorToken, 'E2E Review Permissions');

    // The reviewer has content.review but not content.submit_review.
    const reviewerSubmit = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .set('authorization', `Bearer ${reviewerToken}`)
      .expect(403);

    expect((reviewerSubmit.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');

    // A DRAFT course cannot be reviewed before submission.
    const earlyReview = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .set('authorization', `Bearer ${reviewerToken}`)
      .send({ decision: 'APPROVED' })
      .expect(409);

    expect((earlyReview.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .expect(401);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .set('authorization', `Bearer ${editorToken}`)
      .expect(201);

    const missing = await request(app.getHttpServer())
      .post('/api/v1/admin/courses/99999999-9999-4999-8999-999999999999/review')
      .set('authorization', `Bearer ${reviewerToken}`)
      .send({ decision: 'APPROVED' })
      .expect(404);

    expect((missing.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');
  });
});
