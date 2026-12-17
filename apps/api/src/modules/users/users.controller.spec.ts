import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';
import { AccessTokenGuard } from '../auth/access-token.guard';

import { UsersController } from './users.controller';
import { UsersService } from './users.service';

interface EnvelopeBody {
  success: boolean;
  data: Record<string, unknown> | null;
  error: { code: string } | null;
}

const profile = {
  id: 'u1',
  email: 'lan@example.com',
  displayName: 'Lan',
  isActive: true,
  lastLoginAt: null,
  createdAt: '2026-12-17T00:00:00.000Z',
  updatedAt: '2026-12-17T00:00:00.000Z',
};

describe('UsersController', () => {
  let app: INestApplication;
  const usersService = { getMe: jest.fn(), updateMe: jest.fn() };
  const verifyAsync = jest.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: { verifyAsync } },
        AccessTokenGuard,
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    usersService.getMe.mockReset();
    usersService.updateMe.mockReset();
    verifyAsync.mockReset();
  });

  it('returns the authenticated profile', async () => {
    verifyAsync.mockResolvedValue({ sub: 'u1' });
    usersService.getMe.mockResolvedValue(profile);

    const response = await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .set('authorization', 'Bearer access-token')
      .expect(200);

    const body = response.body as EnvelopeBody;

    expect(body.success).toBe(true);
    expect(body.data?.email).toBe('lan@example.com');
    expect(usersService.getMe).toHaveBeenCalledWith('u1');
  });

  it('requires an access token', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/users/me').expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);
    expect(usersService.getMe).not.toHaveBeenCalled();
  });

  it('reports an expired token as SESSION_EXPIRED', async () => {
    const expired = new Error('jwt expired');
    expired.name = 'TokenExpiredError';
    verifyAsync.mockRejectedValue(expired);

    const response = await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .set('authorization', 'Bearer expired')
      .expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.SESSION_EXPIRED);
  });

  it('updates the authenticated profile with a trimmed display name', async () => {
    verifyAsync.mockResolvedValue({ sub: 'u1' });
    usersService.updateMe.mockResolvedValue({ ...profile, displayName: 'Lan mới' });

    const response = await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('authorization', 'Bearer access-token')
      .send({ displayName: '  Lan mới  ' })
      .expect(200);

    expect((response.body as EnvelopeBody).data?.displayName).toBe('Lan mới');
    expect(usersService.updateMe).toHaveBeenCalledWith('u1', { displayName: 'Lan mới' });
  });

  it('rejects a blank display name and unknown fields before the service runs', async () => {
    verifyAsync.mockResolvedValue({ sub: 'u1' });

    await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('authorization', 'Bearer access-token')
      .send({ displayName: '   ' })
      .expect(400);

    await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('authorization', 'Bearer access-token')
      .send({ displayName: 'Lan', roles: ['SUPER_ADMIN'] })
      .expect(400);

    expect(usersService.updateMe).not.toHaveBeenCalled();
  });
});
