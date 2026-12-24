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
  meta: { pagination?: Record<string, number> };
}

const password = 'mật khẩu rất dài và an toàn';

const bearer = (token: string): Record<string, string> => ({ authorization: `Bearer ${token}` });

/**
 * CMS integration suite (P3-12). Everything is driven through the public HTTP surface (guards,
 * validation, services and Prisma) so the whole authoring -> review -> publication chain is
 * exercised exactly as a CMS client would use it.
 */
describe('CMS lifecycle E2E (P3-12)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  const editorEmail = `e2e.cms.editor.${randomUUID()}@example.com`;
  const reviewerEmail = `e2e.cms.reviewer.${randomUUID()}@example.com`;
  const adminEmail = `e2e.cms.admin.${randomUUID()}@example.com`;
  const studentEmail = `e2e.cms.student.${randomUUID()}@example.com`;

  const courseIds: string[] = [];
  const moduleIds: string[] = [];
  const lessonIds: string[] = [];

  let editorToken = '';
  let reviewerToken = '';
  let adminToken = '';
  let studentToken = '';
  let editorId = '';
  let adminId = '';
  let englishId = '';

  let publishedCourseId = '';
  let publishedLessonIds: string[] = [];

  const server = () => app.getHttpServer();

  async function createAccount(
    email: string,
    role: 'CONTENT_EDITOR' | 'CONTENT_REVIEWER' | 'ADMIN' | null
  ): Promise<{ id: string; token: string }> {
    const registration = await request(server())
      .post('/api/v1/auth/register')
      .send({ email, password, displayName: 'E2E CMS' })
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

    return {
      id: userId,
      token: (login.body as { data: { accessToken: string } }).data.accessToken,
    };
  }

  function coursePayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      languageId: englishId,
      title: 'E2E CMS course',
      slug: `e2e-cms-${randomUUID()}`,
      description: 'Course created by the CMS integration suite',
      isFree: true,
      priceVnd: 0,
      learningObjectives: ['Hoàn thành bài học đầu tiên'],
      ...overrides,
    };
  }

  function lessonPayload(
    title: string,
    overrides: Record<string, unknown> = {}
  ): Record<string, unknown> {
    return {
      title,
      slug: `e2e-cms-lesson-${randomUUID()}`,
      summary: 'Tóm tắt bài học',
      contentBlocks: [
        { type: 'heading', text: 'Chào mừng' },
        { type: 'paragraph', text: 'Nội dung bài học' },
      ],
      estimatedMinutes: 10,
      displayOrder: 1,
      ...overrides,
    };
  }

  function exercisePayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      type: 'TRUE_FALSE',
      prompt: 'Tiếng Việt là ngôn ngữ chính thức của Việt Nam',
      correctAnswer: { value: true },
      points: 2,
      displayOrder: 1,
      ...overrides,
    };
  }

  async function createCourse(
    token: string,
    overrides: Record<string, unknown> = {}
  ): Promise<Record<string, unknown>> {
    const response = await request(server())
      .post('/api/v1/admin/courses')
      .set(bearer(token))
      .send(coursePayload(overrides))
      .expect(201);

    const course = (response.body as EnvelopeBody).data as Record<string, unknown>;
    courseIds.push(String(course.id));

    return course;
  }

  async function createModule(token: string, courseId: string): Promise<string> {
    const response = await request(server())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .set(bearer(token))
      .send({ title: `Module ${randomUUID()}`, description: 'Nội dung module', displayOrder: 1 })
      .expect(201);

    const id = String((response.body as EnvelopeBody).data?.id);
    moduleIds.push(id);

    return id;
  }

  async function createLesson(
    token: string,
    moduleId: string,
    title = 'Lesson one'
  ): Promise<string> {
    const response = await request(server())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .set(bearer(token))
      .send(lessonPayload(title))
      .expect(201);

    const id = String((response.body as EnvelopeBody).data?.id);
    lessonIds.push(id);

    return id;
  }

  async function createExercise(
    token: string,
    lessonId: string,
    overrides: Record<string, unknown> = {}
  ): Promise<string> {
    const response = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .set(bearer(token))
      .send(exercisePayload(overrides))
      .expect(201);

    return String((response.body as EnvelopeBody).data?.id);
  }

  async function submitForReview(
    courseId: string,
    token: string
  ): Promise<Record<string, unknown>> {
    const response = await request(server())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .set(bearer(token))
      .expect(201);

    return (response.body as EnvelopeBody).data as Record<string, unknown>;
  }

  async function reviewCourse(
    courseId: string,
    token: string,
    body: Record<string, unknown>
  ): Promise<{ course: Record<string, unknown>; review: Record<string, unknown> }> {
    const response = await request(server())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .set(bearer(token))
      .send(body)
      .expect(201);

    return (response.body as EnvelopeBody).data as {
      course: Record<string, unknown>;
      review: Record<string, unknown>;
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

    englishId = english.id;

    const editor = await createAccount(editorEmail, 'CONTENT_EDITOR');
    editorId = editor.id;
    editorToken = editor.token;
    reviewerToken = (await createAccount(reviewerEmail, 'CONTENT_REVIEWER')).token;
    const admin = await createAccount(adminEmail, 'ADMIN');
    adminId = admin.id;
    adminToken = admin.token;
    studentToken = (await createAccount(studentEmail, null)).token;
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
      where: { email: { in: [editorEmail, reviewerEmail, adminEmail, studentEmail] } },
    });
    await prisma.$disconnect();
    await app.close();
  });

  it('guards authoring endpoints and reports validation failures precisely', async () => {
    await request(server()).post('/api/v1/admin/courses').send(coursePayload()).expect(401);

    const forbidden = await request(server())
      .post('/api/v1/admin/courses')
      .set(bearer(studentToken))
      .send(coursePayload())
      .expect(403);
    expect((forbidden.body as EnvelopeBody).error?.code).toBe('PERMISSION_DENIED');

    const invalid = await request(server())
      .post('/api/v1/admin/courses')
      .set(bearer(editorToken))
      .send(coursePayload({ learningObjectives: [] }))
      .expect(400);
    expect((invalid.body as EnvelopeBody).error?.code).toBe('VALIDATION_ERROR');
    expect((invalid.body as EnvelopeBody).error?.details?.map((detail) => detail.field)).toContain(
      'learningObjectives'
    );

    const pricing = await request(server())
      .post('/api/v1/admin/courses')
      .set(bearer(editorToken))
      .send(coursePayload({ isFree: true, priceVnd: 150000 }))
      .expect(400);
    expect((pricing.body as EnvelopeBody).error?.details?.map((detail) => detail.field)).toContain(
      'priceVnd'
    );

    const slug = `e2e-cms-duplicate-${randomUUID()}`;
    await createCourse(editorToken, { slug });

    const duplicate = await request(server())
      .post('/api/v1/admin/courses')
      .set(bearer(editorToken))
      .send(coursePayload({ slug }))
      .expect(409);
    expect((duplicate.body as EnvelopeBody).error?.code).toBe('RESOURCE_CONFLICT');

    await request(server())
      .post(`/api/v1/admin/courses/${randomUUID()}/modules`)
      .set(bearer(editorToken))
      .send({ title: 'Module lạc' })
      .expect(404);

    await request(server())
      .post(`/api/v1/admin/modules/${randomUUID()}/lessons`)
      .set(bearer(editorToken))
      .send(lessonPayload('Lesson lạc'))
      .expect(404);

    await request(server())
      .post(`/api/v1/admin/lessons/${randomUUID()}/exercises`)
      .set(bearer(editorToken))
      .send(exercisePayload())
      .expect(404);

    const courseId = String((await createCourse(editorToken)).id);
    const moduleId = await createModule(editorToken, courseId);

    const badLesson = await request(server())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .set(bearer(editorToken))
      .send(lessonPayload('Block sai', { contentBlocks: [{ type: 'paragraph' }] }))
      .expect(400);
    expect((badLesson.body as EnvelopeBody).error?.details?.map((detail) => detail.field)).toEqual([
      'contentBlocks[0].text',
    ]);

    const lessonId = await createLesson(editorToken, moduleId, 'Lesson for exercise validation');

    const badExercise = await request(server())
      .post(`/api/v1/admin/lessons/${lessonId}/exercises`)
      .set(bearer(editorToken))
      .send(
        exercisePayload({
          type: 'MULTIPLE_CHOICE',
          options: [{ id: 'a', text: 'A' }],
          correctAnswer: { optionId: 'a' },
        })
      )
      .expect(400);
    expect(
      (badExercise.body as EnvelopeBody).error?.details?.map((detail) => detail.field)
    ).toContain('options');
  });

  it('runs authoring, rejection, resubmission, approval and publication end to end', async () => {
    const course = await createCourse(editorToken, { title: 'E2E CMS lifecycle' });
    const courseId = String(course.id);
    expect(course.status).toBe('DRAFT');
    expect(course.authorId).toBe(editorId);

    const moduleId = await createModule(editorToken, courseId);
    const firstLesson = await createLesson(editorToken, moduleId, 'Lesson one');
    const secondLesson = await createLesson(editorToken, moduleId, 'Lesson two');
    await createExercise(editorToken, firstLesson);

    // Reviewers cannot submit somebody else's course for review.
    await request(server())
      .post(`/api/v1/admin/courses/${courseId}/submit-review`)
      .set(bearer(reviewerToken))
      .expect(403);

    const submitted = await submitForReview(courseId, editorToken);
    expect(submitted.status).toBe('IN_REVIEW');

    // Content is frozen as soon as the course leaves DRAFT (DEC-024).
    await request(server())
      .patch(`/api/v1/admin/courses/${courseId}`)
      .set(bearer(editorToken))
      .send({ title: 'Không được sửa' })
      .expect(409);
    await request(server())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .set(bearer(editorToken))
      .send({ title: 'Không được thêm' })
      .expect(409);
    await request(server())
      .post(`/api/v1/admin/modules/${moduleId}/lessons`)
      .set(bearer(editorToken))
      .send(lessonPayload('Không được thêm'))
      .expect(409);
    await request(server())
      .post(`/api/v1/admin/lessons/${firstLesson}/exercises`)
      .set(bearer(editorToken))
      .send(exercisePayload())
      .expect(409);
    await request(server())
      .patch(`/api/v1/admin/lessons/${secondLesson}`)
      .set(bearer(editorToken))
      .send({ title: 'Không được sửa' })
      .expect(409);

    // Rejection must explain itself (DEC-027).
    const missingComment = await request(server())
      .post(`/api/v1/admin/courses/${courseId}/review`)
      .set(bearer(reviewerToken))
      .send({ decision: 'REJECTED' })
      .expect(400);
    expect(
      (missingComment.body as EnvelopeBody).error?.details?.map((detail) => detail.field)
    ).toContain('comment');

    const rejected = await reviewCourse(courseId, reviewerToken, {
      decision: 'REJECTED',
      comment: 'Bổ sung thêm bài tập ngữ pháp',
    });
    expect(rejected.course.status).toBe('DRAFT');
    expect(rejected.review.decision).toBe('REJECTED');

    // A rejected course reopens for the author.
    const edited = await request(server())
      .patch(`/api/v1/admin/courses/${courseId}`)
      .set(bearer(editorToken))
      .send({ shortDescription: 'Bản đã chỉnh sau khi bị trả lại' })
      .expect(200);
    expect((edited.body as EnvelopeBody).data?.shortDescription).toBe(
      'Bản đã chỉnh sau khi bị trả lại'
    );

    const resubmitted = await submitForReview(courseId, editorToken);
    expect(resubmitted.status).toBe('IN_REVIEW');

    const approved = await reviewCourse(courseId, reviewerToken, { decision: 'APPROVED' });
    expect(approved.course.status).toBe('APPROVED');

    // Only content.publish may publish; the author and learners cannot.
    await request(server())
      .post(`/api/v1/admin/courses/${courseId}/publish`)
      .set(bearer(editorToken))
      .expect(403);
    await request(server())
      .post(`/api/v1/admin/courses/${courseId}/publish`)
      .set(bearer(studentToken))
      .expect(403);
    await request(server()).post(`/api/v1/admin/courses/${courseId}/publish`).expect(401);

    const published = await request(server())
      .post(`/api/v1/admin/courses/${courseId}/publish`)
      .set(bearer(adminToken))
      .expect(201);
    const publishedCourse = (published.body as EnvelopeBody).data as Record<string, unknown>;
    expect(publishedCourse.status).toBe('PUBLISHED');
    expect(publishedCourse.version).toBe(1);
    expect(typeof publishedCourse.publishedAt).toBe('string');

    publishedCourseId = courseId;
    publishedLessonIds = [firstLesson, secondLesson];

    // Published content is frozen for authors (DEC-028).
    await request(server())
      .patch(`/api/v1/admin/courses/${courseId}`)
      .set(bearer(editorToken))
      .send({ title: 'Không được sửa sau xuất bản' })
      .expect(409);
    await request(server())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .set(bearer(editorToken))
      .send({ title: 'Không được thêm sau xuất bản' })
      .expect(409);

    const [history, snapshots, lessons, modules, exercises, reviews] = await Promise.all([
      prisma.publicationHistory.findMany({ where: { courseId } }),
      prisma.lessonVersion.findMany({ where: { lessonId: { in: [firstLesson, secondLesson] } } }),
      prisma.lesson.findMany({
        where: { id: { in: [firstLesson, secondLesson] } },
        select: { isPublished: true, version: true },
      }),
      prisma.courseModule.findMany({ where: { id: moduleId }, select: { isPublished: true } }),
      prisma.exercise.findMany({ where: { lessonId: firstLesson }, select: { isPublished: true } }),
      prisma.contentReview.findMany({ where: { courseId }, select: { decision: true } }),
    ]);

    expect(history).toHaveLength(1);
    expect(history[0].version).toBe(1);
    expect(history[0].publishedById).toBe(adminId);

    expect(snapshots).toHaveLength(2);
    const firstSnapshot = snapshots.find((snapshot) => snapshot.lessonId === firstLesson);
    expect(firstSnapshot?.version).toBe(1);
    expect(firstSnapshot?.title).toBe('Lesson one');
    expect(firstSnapshot?.contentBlocks).toEqual([
      { type: 'heading', text: 'Chào mừng' },
      { type: 'paragraph', text: 'Nội dung bài học' },
    ]);

    expect(lessons).toHaveLength(2);
    expect(lessons.every((row) => row.isPublished && row.version === 1)).toBe(true);
    expect(modules.every((row) => row.isPublished)).toBe(true);
    expect(exercises.every((row) => row.isPublished)).toBe(true);
    expect(reviews.map((row) => row.decision).sort()).toEqual(['APPROVED', 'REJECTED']);

    // A second publication is impossible while the course is PUBLISHED.
    await request(server())
      .post(`/api/v1/admin/courses/${courseId}/publish`)
      .set(bearer(adminToken))
      .expect(409);
  });

  it('serves paginated publication history and lesson snapshots to permitted readers', async () => {
    const publications = await request(server())
      .get(`/api/v1/admin/courses/${publishedCourseId}/publications`)
      .set(bearer(adminToken))
      .expect(200);
    const publicationsBody = publications.body as EnvelopeBody & {
      data: Array<Record<string, unknown>>;
    };
    expect(publicationsBody.data).toHaveLength(1);
    expect(publicationsBody.data[0]).toMatchObject({ version: 1, publishedById: adminId });
    expect(publicationsBody.meta.pagination).toMatchObject({ page: 1, pageSize: 20, total: 1 });

    await request(server())
      .get(`/api/v1/admin/courses/${publishedCourseId}/publications`)
      .set(bearer(reviewerToken))
      .expect(200);

    await request(server())
      .get(`/api/v1/admin/courses/${publishedCourseId}/publications`)
      .set(bearer(editorToken))
      .expect(403);

    await request(server())
      .get(`/api/v1/admin/courses/${publishedCourseId}/publications`)
      .expect(401);

    for (const lessonId of publishedLessonIds) {
      const versions = await request(server())
        .get(`/api/v1/admin/lessons/${lessonId}/versions`)
        .set(bearer(reviewerToken))
        .expect(200);
      const versionsBody = versions.body as EnvelopeBody & {
        data: Array<Record<string, unknown>>;
      };
      expect(versionsBody.data).toHaveLength(1);
      expect(versionsBody.data[0].version).toBe(1);
      expect(versionsBody.data[0].lessonId).toBe(lessonId);
    }

    await request(server())
      .get(`/api/v1/admin/lessons/${randomUUID()}/versions`)
      .set(bearer(adminToken))
      .expect(404);

    await request(server())
      .get(`/api/v1/admin/courses/${randomUUID()}/publications`)
      .set(bearer(adminToken))
      .expect(404);
  });
});
