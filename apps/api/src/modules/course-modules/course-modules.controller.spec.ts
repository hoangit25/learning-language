import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';
import { AccessTokenGuard } from '../auth/access-token.guard';
import { PermissionsGuard } from '../authorization/permissions.guard';

import { CourseModulesController } from './course-modules.controller';
import { CourseModulesService } from './course-modules.service';

interface EnvelopeBody {
  success: boolean;
  data: unknown;
  error: { code: string } | null;
}

const courseId = '66666666-6666-4666-8666-666666666666';
const moduleId = '77777777-7777-4777-8777-777777777777';

const moduleRecord = {
  id: moduleId,
  courseId,
  title: 'Module 1',
  description: null,
  displayOrder: 1,
  isPublished: false,
};

describe('CourseModulesController', () => {
  let app: INestApplication;
  const modulesService = { create: jest.fn(), update: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CourseModulesController],
      providers: [{ provide: CourseModulesService, useValue: modulesService }],
    })
      .overrideGuard(AccessTokenGuard)
      .useValue({
        canActivate: (context: {
          switchToHttp: () => { getRequest: () => Record<string, unknown> };
        }) => {
          context.switchToHttp().getRequest().auth = { userId: 'editor-1' };
          return true;
        },
      })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    modulesService.create.mockReset();
    modulesService.update.mockReset();
  });

  it('creates a module and trims its title', async () => {
    modulesService.create.mockResolvedValue(moduleRecord);

    const response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .send({ title: '  Module 1  ', displayOrder: 1 })
      .expect(201);

    expect((response.body as EnvelopeBody).data).toEqual(moduleRecord);
    expect(modulesService.create).toHaveBeenCalledWith(courseId, {
      title: 'Module 1',
      displayOrder: 1,
    });
  });

  it('rejects invalid payloads and ids before the service runs', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .send({ title: '   ' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/admin/courses/not-a-uuid/modules')
      .send({ title: 'Module 1' })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/v1/admin/modules/not-a-uuid')
      .send({ title: 'Renamed' })
      .expect(400);

    expect(modulesService.create).not.toHaveBeenCalled();
    expect(modulesService.update).not.toHaveBeenCalled();
  });

  it('updates a module', async () => {
    modulesService.update.mockResolvedValue({ ...moduleRecord, title: 'Renamed' });

    const response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/modules/${moduleId}`)
      .send({ title: 'Renamed' })
      .expect(200);

    expect((response.body as EnvelopeBody).data).toEqual(
      expect.objectContaining({ title: 'Renamed' })
    );
    expect(modulesService.update).toHaveBeenCalledWith(moduleId, { title: 'Renamed' });
  });

  it('maps domain errors', async () => {
    modulesService.create.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_CONFLICT, 'Chỉ có thể thêm module ở DRAFT')
    );

    let response = await request(app.getHttpServer())
      .post(`/api/v1/admin/courses/${courseId}/modules`)
      .send({ title: 'Module 1' })
      .expect(409);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_CONFLICT);

    modulesService.update.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Module không tồn tại')
    );

    response = await request(app.getHttpServer())
      .patch(`/api/v1/admin/modules/${moduleId}`)
      .send({ title: 'Renamed' })
      .expect(404);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
  });
});
