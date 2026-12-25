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
  meta: Record<string, unknown>;
}

interface OutlineLesson {
  title: string;
  slug: string;
  estimatedMinutes: number;
  version: number;
}

interface OutlineModule {
  title: string;
  lessons: OutlineLesson[];
}

interface DetailBody {
  id: string;
  title: string;
  description: string;
  learningObjectives: string[];
  prerequisites: string[];
  version: number;
  language: { code: string };
  curriculum: {
    moduleCount: number;
    lessonCount: number;
    totalEstimatedMinutes: number;
    modules: OutlineModule[];
  };
}

const languageCode = 'xx-p402';

describe('Public course detail E2E (real database)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let languageId = '';
  let publishedId = '';
  let draftId = '';
  let archivedId = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();

    prisma = new PrismaClient();

    const language = await prisma.language.create({
      data: {
        code: languageCode,
        name: 'Detail language',
        nativeName: 'Detail',
        displayOrder: 98,
      },
      select: { id: true },
    });

    languageId = language.id;

    const published = await prisma.course.create({
      data: {
        languageId,
        title: 'Published detail course',
        slug: 'p402-published',
        description: 'Full published description',
        shortDescription: 'Short description',
        status: 'PUBLISHED',
        isFree: false,
        priceVnd: 299000,
        estimatedHours: 8,
        learningObjectives: ['Objective one', 'Objective two'],
        prerequisites: ['Alphabet'],
        publishedAt: new Date('2026-12-21T09:00:00.000Z'),
        version: 3,
      },
      select: { id: true },
    });

    publishedId = published.id;

    const firstModule = await prisma.courseModule.create({
      data: {
        courseId: publishedId,
        title: 'Module one',
        description: 'First module',
        displayOrder: 1,
        isPublished: true,
      },
      select: { id: true },
    });

    await prisma.courseModule.create({
      data: {
        courseId: publishedId,
        title: 'Draft module',
        displayOrder: 2,
        isPublished: false,
      },
    });

    const secondLesson = await prisma.lesson.create({
      data: {
        moduleId: firstModule.id,
        title: 'Lesson two',
        slug: 'p402-lesson-two',
        summary: 'Second lesson',
        contentBlocks: [{ type: 'paragraph', text: 'Beta' }],
        estimatedMinutes: 20,
        displayOrder: 2,
        isPublished: true,
        version: 4,
      },
      select: { id: true },
    });

    await prisma.lesson.create({
      data: {
        moduleId: firstModule.id,
        title: 'Lesson one',
        slug: 'p402-lesson-one',
        summary: 'First lesson',
        contentBlocks: [{ type: 'paragraph', text: 'Alpha' }],
        estimatedMinutes: 10,
        displayOrder: 1,
        isPublished: true,
      },
    });

    await prisma.lesson.create({
      data: {
        moduleId: firstModule.id,
        title: 'Unpublished lesson',
        slug: 'p402-lesson-hidden',
        contentBlocks: [{ type: 'paragraph', text: 'Hidden' }],
        estimatedMinutes: 30,
        displayOrder: 3,
        isPublished: false,
      },
    });

    await prisma.exercise.create({
      data: {
        lessonId: secondLesson.id,
        type: 'MULTIPLE_CHOICE',
        prompt: 'Pick one',
        options: ['A', 'B'],
        correctAnswer: 'A',
        isPublished: true,
      },
    });

    const draft = await prisma.course.create({
      data: {
        languageId,
        title: 'Draft detail course',
        slug: 'p402-draft',
        description: 'Draft description',
        status: 'DRAFT',
        isFree: true,
        priceVnd: 0,
        learningObjectives: ['Draft objective'],
      },
      select: { id: true },
    });

    draftId = draft.id;

    const archived = await prisma.course.create({
      data: {
        languageId,
        title: 'Archived detail course',
        slug: 'p402-archived',
        description: 'Archived description',
        status: 'ARCHIVED',
        isFree: true,
        priceVnd: 0,
        learningObjectives: ['Archived objective'],
        publishedAt: new Date('2026-12-22T09:00:00.000Z'),
      },
      select: { id: true },
    });

    archivedId = archived.id;
  });

  afterAll(async () => {
    const modules = await prisma.courseModule.findMany({
      where: { course: { languageId } },
      select: { id: true },
    });
    const moduleIds = modules.map((module) => module.id);

    await prisma.exercise.deleteMany({ where: { lesson: { moduleId: { in: moduleIds } } } });
    await prisma.lesson.deleteMany({ where: { moduleId: { in: moduleIds } } });
    await prisma.courseModule.deleteMany({ where: { id: { in: moduleIds } } });
    await prisma.course.deleteMany({ where: { languageId } });
    await prisma.language.delete({ where: { id: languageId } });
    await prisma.$disconnect();
    await app.close();
  });

  it('returns the published course with its published curriculum outline', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/courses/${publishedId}`)
      .expect(200);

    const body = response.body as EnvelopeBody;
    const detail = body.data as DetailBody;

    expect(body.success).toBe(true);
    expect(detail).toEqual(
      expect.objectContaining({
        id: publishedId,
        title: 'Published detail course',
        description: 'Full published description',
        version: 3,
        learningObjectives: ['Objective one', 'Objective two'],
        prerequisites: ['Alphabet'],
      })
    );
    expect(detail.language).toEqual(expect.objectContaining({ code: languageCode }));

    expect(detail.curriculum.moduleCount).toBe(1);
    expect(detail.curriculum.lessonCount).toBe(2);
    expect(detail.curriculum.totalEstimatedMinutes).toBe(30);
    expect(detail.curriculum.modules.map((module) => module.title)).toEqual(['Module one']);
    expect(detail.curriculum.modules[0].lessons).toEqual([
      expect.objectContaining({ slug: 'p402-lesson-one', estimatedMinutes: 10, version: 1 }),
      expect.objectContaining({ slug: 'p402-lesson-two', estimatedMinutes: 20, version: 4 }),
    ]);
  });

  it('never exposes authoring fields, lesson bodies or exercise answers', async () => {
    const response = await request(app.getHttpServer())
      .get(`/api/v1/courses/${publishedId}`)
      .expect(200);

    const detail = (response.body as EnvelopeBody).data as DetailBody & Record<string, unknown>;

    expect(detail).not.toHaveProperty('authorId');
    expect(detail).not.toHaveProperty('status');
    expect(detail).not.toHaveProperty('createdAt');

    const modules = detail.curriculum.modules as unknown as Array<Record<string, unknown>>;
    const [module] = modules;
    const [lesson] = module.lessons as Array<Record<string, unknown>>;

    expect(module).not.toHaveProperty('isPublished');
    expect(lesson).not.toHaveProperty('contentBlocks');
    expect(detail).not.toHaveProperty('exercises');
    expect(JSON.stringify(detail)).not.toContain('correctAnswer');
    expect(JSON.stringify(detail)).not.toContain('Hidden');
  });

  it('hides draft, archived and unknown courses behind the same 404', async () => {
    for (const id of [draftId, archivedId, '00000000-0000-4000-8000-000000000000']) {
      const response = await request(app.getHttpServer()).get(`/api/v1/courses/${id}`).expect(404);

      expect((response.body as EnvelopeBody).error?.code).toBe('RESOURCE_NOT_FOUND');
    }
  });

  it('rejects a malformed course id', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/courses/not-a-uuid')
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe('VALIDATION_ERROR');
  });
});
