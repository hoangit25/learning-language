import { Body, ConflictException, Controller, Get, Post, Query } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { IsEmail, IsString, MinLength } from 'class-validator';
import request from 'supertest';

import { paginated } from './common/pagination/pagination';
import { PaginationQueryDto } from './common/pagination/pagination-query.dto';
import { HealthController } from './modules/health/health.controller';
import { PrismaService } from './prisma/prisma.service';
import { configureApp } from './setup-app';

class CreateThingDto {
  @IsString()
  @MinLength(3)
  name!: string;

  @IsEmail()
  email!: string;
}

@Controller('test')
class TestController {
  @Get('ok')
  ok(): { message: string } {
    return { message: 'ok' };
  }

  @Get('paginated')
  paginated(): ReturnType<typeof paginated<string>> {
    return paginated(['a', 'b'], {}, 42);
  }

  @Get('paginated-query')
  paginatedQuery(@Query() query: PaginationQueryDto): ReturnType<typeof paginated<string>> {
    return paginated(['a', 'b'], query, 42);
  }

  @Post('validate')
  validate(@Body() body: CreateThingDto): CreateThingDto {
    return body;
  }

  @Get('conflict')
  conflict(): never {
    throw new ConflictException({ code: 'RESOURCE_CONFLICT', message: 'Slug already exists' });
  }

  @Get('boom')
  boom(): never {
    throw new Error('connection refused for user postgres password=hunter2');
  }
}

function metaOf(body: Record<string, unknown>): Record<string, unknown> {
  return body.meta as Record<string, unknown>;
}

describe('API foundation (envelope, error mapping, pagination)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [TestController, HealthController],
      providers: [
        {
          provide: ConfigService,
          useValue: {
            get: (key: string): string | undefined => (key === 'APP_VERSION' ? '0.0.0' : undefined),
          },
        },
        {
          // The foundation suite stays database-free; the probe is covered in health.controller.spec.ts.
          provide: PrismaService,
          useValue: { $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]) },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('wraps successful responses in the approved envelope', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/test/ok').expect(200);
    const body = response.body as Record<string, unknown>;

    expect(body.success).toBe(true);
    expect(body.error).toBeNull();
    expect(body.data).toEqual({ message: 'ok' });
    expect(metaOf(body).version).toBe('v1');
    expect(typeof metaOf(body).requestId).toBe('string');
    expect(typeof metaOf(body).timestamp).toBe('string');
    expect(metaOf(body).pagination).toBeUndefined();
    expect(response.headers['x-request-id']).toBe(metaOf(body).requestId);
  });

  it('honours a client supplied request id', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/test/ok')
      .set('x-request-id', 'req-123')
      .expect(200);

    expect(metaOf(response.body as Record<string, unknown>).requestId).toBe('req-123');
  });

  it('returns VALIDATION_ERROR with field details', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/test/validate')
      .send({ name: 'a' })
      .expect(400);
    const body = response.body as Record<string, unknown>;
    const error = body.error as Record<string, unknown>;

    expect(body.success).toBe(false);
    expect(body.data).toBeNull();
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(error.details)).toBe(true);

    const fields = (error.details as Array<{ field: string }>).map((entry) => entry.field);

    expect(fields).toEqual(expect.arrayContaining(['name', 'email']));
  });

  it('rejects unknown properties instead of silently stripping them', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/test/validate')
      .send({ name: 'abc', email: 'a@b.co', isAdmin: true })
      .expect(400);

    expect((response.body as { error: { code: string } }).error.code).toBe('VALIDATION_ERROR');
  });

  it('accepts a valid payload', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/test/validate')
      .send({ name: 'abc', email: 'a@b.co' })
      .expect(201);

    expect((response.body as { success: boolean }).success).toBe(true);
    expect((response.body as { data: unknown }).data).toEqual({ name: 'abc', email: 'a@b.co' });
  });

  it('hoists pagination into meta and applies defaults', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/test/paginated').expect(200);
    const body = response.body as Record<string, unknown>;

    expect(body.data).toEqual(['a', 'b']);
    expect(metaOf(body).pagination).toEqual({ page: 1, pageSize: 20, total: 42, totalPages: 3 });
  });

  it('applies explicit pagination values', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/test/paginated-query?page=2&pageSize=5')
      .expect(200);

    expect(metaOf(response.body as Record<string, unknown>).pagination).toEqual({
      page: 2,
      pageSize: 5,
      total: 42,
      totalPages: 9,
    });
  });

  it('rejects pageSize above the approved maximum', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/test/paginated-query?pageSize=101')
      .expect(400);
    const error = (response.body as { error: { code: string; details: Array<{ field: string }> } })
      .error;

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details.map((entry) => entry.field)).toContain('pageSize');
  });

  it('maps a domain conflict to RESOURCE_CONFLICT', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/test/conflict').expect(409);
    const error = (response.body as { error: { code: string; message: string } }).error;

    expect(error.code).toBe('RESOURCE_CONFLICT');
    expect(error.message).toBe('Slug already exists');
  });

  it('hides internal error details behind INTERNAL_SERVER_ERROR', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/test/boom').expect(500);
    const body = response.body as { success: boolean; error: { code: string; message: string } };

    expect(body.success).toBe(false);
    expect(body.error.code).toBe('INTERNAL_SERVER_ERROR');
    expect(JSON.stringify(body)).not.toContain('hunter2');
    expect(JSON.stringify(body)).not.toContain('connection refused');
  });

  it('maps unknown routes to RESOURCE_NOT_FOUND', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/does-not-exist').expect(404);

    expect((response.body as { error: { code: string } }).error.code).toBe('RESOURCE_NOT_FOUND');
  });

  it('serves /health outside the prefix and without the envelope', async () => {
    const response = await request(app.getHttpServer()).get('/health').expect(200);
    const body = response.body as {
      success?: boolean;
      status: string;
      version: string;
      services: Record<string, string>;
    };

    expect(body.success).toBeUndefined();
    expect(body.status).toBe('ok');
    expect(body.version).toBe('0.0.0');
    expect(body.services.database).toBe('ok');
  });
});
