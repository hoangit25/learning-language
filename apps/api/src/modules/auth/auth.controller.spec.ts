import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { configureApp } from '../../setup-app';

import { AccessTokenGuard } from './access-token.guard';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

interface EnvelopeBody {
  success: boolean;
  data: { user: Record<string, unknown> } | null;
  error: { code: string; message: string; details: Array<{ field: string }> | null } | null;
}

const validBody = {
  email: 'lan@example.com',
  password: 'mật khẩu rất dài và an toàn',
  displayName: 'Lan',
};

describe('AuthController registration', () => {
  let app: INestApplication;
  const authService = {
    register: jest.fn(),
    login: jest.fn(),
    logout: jest.fn(),
    logoutAll: jest.fn(),
    refresh: jest.fn(),
    forgotPassword: jest.fn(),
    resetPassword: jest.fn(),
  };
  const verifyAsync = jest.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string): string | undefined => (key === 'NODE_ENV' ? 'test' : undefined),
          },
        },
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
    authService.register.mockReset();
    authService.login.mockReset();
    authService.logout.mockReset();
    authService.logoutAll.mockReset();
    authService.refresh.mockReset();
    authService.forgotPassword.mockReset();
    authService.resetPassword.mockReset();
    verifyAsync.mockReset();
  });

  it('returns 201 with the envelope and the public user', async () => {
    authService.register.mockResolvedValue({
      id: 'u1',
      email: 'lan@example.com',
      displayName: 'Lan',
      isActive: true,
      lastLoginAt: null,
      createdAt: '2026-12-17T00:00:00.000Z',
      updatedAt: '2026-12-17T00:00:00.000Z',
    });

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send(validBody)
      .expect(201);

    const body = response.body as EnvelopeBody;

    expect(body.success).toBe(true);
    expect(body.data?.user.email).toBe('lan@example.com');
    expect(JSON.stringify(body)).not.toContain('passwordHash');
    expect(authService.register).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'lan@example.com', displayName: 'Lan' })
    );
  });

  it('trims the display name before the service sees it', async () => {
    authService.register.mockResolvedValue({ id: 'u1' });

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ ...validBody, displayName: '  Lan  ' })
      .expect(201);

    expect(authService.register).toHaveBeenCalledWith(
      expect.objectContaining({ displayName: 'Lan' })
    );
  });

  it('trims a pasted email before validating it', async () => {
    authService.register.mockResolvedValue({ id: 'u1' });

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ ...validBody, email: '  Lan@Example.com  ' })
      .expect(201);

    expect(authService.register).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'Lan@Example.com' })
    );
  });

  it('rejects a short password with VALIDATION_ERROR details', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ ...validBody, password: 'short' })
      .expect(400);

    const body = response.body as EnvelopeBody;

    expect(body.error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(body.error?.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'password' })])
    );
    expect(authService.register).not.toHaveBeenCalled();
  });

  it('rejects an invalid email address', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ ...validBody, email: 'not-an-email' })
      .expect(400);

    const body = response.body as EnvelopeBody;

    expect(body.error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(body.error?.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'email' })])
    );
  });

  it('rejects a blank display name after trimming', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ ...validBody, displayName: '   ' })
      .expect(400);

    const body = response.body as EnvelopeBody;

    expect(body.error?.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'displayName' })])
    );
  });

  it('rejects unknown properties instead of accepting privilege fields', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ ...validBody, isAdmin: true })
      .expect(400);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);
  });

  it('logs in with an access token in the body and an httpOnly refresh cookie', async () => {
    authService.login.mockResolvedValue({
      user: {
        id: 'u1',
        email: 'lan@example.com',
        displayName: 'Lan',
        isActive: true,
        lastLoginAt: null,
        createdAt: '2026-12-17T00:00:00.000Z',
        updatedAt: '2026-12-17T00:00:00.000Z',
      },
      accessToken: 'access-token',
      refreshToken: 'refresh-token-value',
      refreshTokenExpiresAt: new Date('2026-12-24T00:00:00.000Z'),
      expiresIn: 900,
    });

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set('user-agent', 'jest-agent')
      .send({ email: 'lan@example.com', password: 'mật khẩu rất dài' })
      .expect(200);

    const body = response.body as {
      success: boolean;
      data: { accessToken: string; expiresIn: number; user: { email: string } };
    };

    expect(body.success).toBe(true);
    expect(body.data.accessToken).toBe('access-token');
    expect(body.data.expiresIn).toBe(900);
    expect(body.data.user.email).toBe('lan@example.com');
    expect(JSON.stringify(body)).not.toContain('refresh-token-value');

    const setCookieHeader = response.headers['set-cookie'] as string | string[] | undefined;
    const setCookie = Array.isArray(setCookieHeader)
      ? setCookieHeader.join(';')
      : String(setCookieHeader ?? '');

    expect(setCookie).toContain('refresh_token=refresh-token-value');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('Path=/api/v1/auth');
    expect(setCookie).toContain('SameSite=Lax');
    expect(authService.login).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'lan@example.com' }),
      expect.objectContaining({ userAgent: 'jest-agent' })
    );
  });

  it('maps INVALID_CREDENTIALS to 401 without setting a cookie', async () => {
    authService.login.mockRejectedValue(
      new AppException(ERROR_CODES.INVALID_CREDENTIALS, 'Email hoặc mật khẩu không đúng')
    );

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'lan@example.com', password: 'wrong-password' })
      .expect(401);

    const body = response.body as EnvelopeBody;

    expect(body.error?.code).toBe(ERROR_CODES.INVALID_CREDENTIALS);
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  it('validates login input before calling the service', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'lan@example.com', password: '' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'not-an-email', password: 'x' })
      .expect(400);

    expect(authService.login).not.toHaveBeenCalled();
  });

  it('logs out by revoking the cookie session and clearing the cookie', async () => {
    authService.logout.mockResolvedValue(true);

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('cookie', 'refresh_token=opaque-refresh-token')
      .expect(200);

    expect((response.body as { data: { revoked: boolean } }).data.revoked).toBe(true);
    expect(authService.logout).toHaveBeenCalledWith('opaque-refresh-token');

    const setCookieHeader = response.headers['set-cookie'] as string | string[] | undefined;
    const setCookie = Array.isArray(setCookieHeader)
      ? setCookieHeader.join(';')
      : String(setCookieHeader ?? '');

    expect(setCookie).toContain('refresh_token=;');
    expect(setCookie).toContain('Expires=Thu, 01 Jan 1970');
  });

  it('logs out idempotently when no cookie is present', async () => {
    authService.logout.mockResolvedValue(false);

    const response = await request(app.getHttpServer()).post('/api/v1/auth/logout').expect(200);

    expect((response.body as { data: { revoked: boolean } }).data.revoked).toBe(false);
    expect(authService.logout).toHaveBeenCalledWith(null);
  });

  it('revokes every session when a valid access token is provided', async () => {
    verifyAsync.mockResolvedValue({ sub: 'u1' });
    authService.logoutAll.mockResolvedValue(2);

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/logout-all')
      .set('authorization', 'Bearer access-token')
      .expect(200);

    expect((response.body as { data: { revoked: number } }).data.revoked).toBe(2);
    expect(authService.logoutAll).toHaveBeenCalledWith('u1');
  });

  it('rejects logout-all without a bearer token', async () => {
    const response = await request(app.getHttpServer()).post('/api/v1/auth/logout-all').expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);
    expect(authService.logoutAll).not.toHaveBeenCalled();
  });

  it('rejects logout-all with an expired access token', async () => {
    const expired = new Error('jwt expired');
    expired.name = 'TokenExpiredError';
    verifyAsync.mockRejectedValue(expired);

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/logout-all')
      .set('authorization', 'Bearer expired')
      .expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.SESSION_EXPIRED);
  });

  it('rotates the session and replaces the refresh cookie', async () => {
    authService.refresh.mockResolvedValue({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
      refreshTokenExpiresAt: new Date('2026-12-24T00:00:00.000Z'),
      expiresIn: 900,
    });

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('cookie', 'refresh_token=old-refresh-token')
      .set('user-agent', 'jest-agent')
      .expect(200);

    const body = response.body as {
      success: boolean;
      data: { accessToken: string; expiresIn: number };
    };

    expect(body.success).toBe(true);
    expect(body.data.accessToken).toBe('new-access-token');
    expect(body.data.expiresIn).toBe(900);
    expect(JSON.stringify(body)).not.toContain('new-refresh-token');

    const setCookieHeader = response.headers['set-cookie'] as string | string[] | undefined;
    const setCookie = Array.isArray(setCookieHeader)
      ? setCookieHeader.join(';')
      : String(setCookieHeader ?? '');

    expect(setCookie).toContain('refresh_token=new-refresh-token');
    expect(setCookie).toContain('Path=/api/v1/auth');
    expect(authService.refresh).toHaveBeenCalledWith(
      'old-refresh-token',
      expect.objectContaining({ userAgent: 'jest-agent' })
    );
  });

  it('clears the cookie when a refresh is refused', async () => {
    authService.refresh.mockRejectedValue(
      new AppException(ERROR_CODES.SESSION_EXPIRED, 'Phiên đăng nhập đã hết hạn')
    );

    const response = await request(app.getHttpServer()).post('/api/v1/auth/refresh').expect(401);

    expect((response.body as EnvelopeBody).error?.code).toBe(ERROR_CODES.SESSION_EXPIRED);
    expect(authService.refresh).toHaveBeenCalledWith(null, expect.anything());

    const setCookieHeader = response.headers['set-cookie'] as string | string[] | undefined;
    const setCookie = Array.isArray(setCookieHeader)
      ? setCookieHeader.join(';')
      : String(setCookieHeader ?? '');

    expect(setCookie).toContain('refresh_token=;');
    expect(setCookie).toContain('Expires=Thu, 01 Jan 1970');
  });

  it('starts password recovery with the same response for every email', async () => {
    authService.forgotPassword.mockResolvedValue(undefined);

    const known = await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'lan@example.com' })
      .expect(200);

    const unknown = await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'nobody@example.com' })
      .expect(200);

    expect((known.body as { data: { requested: boolean } }).data.requested).toBe(true);
    expect((unknown.body as { data: { requested: boolean } }).data).toEqual({
      requested: true,
    });
  });

  it('validates the email before starting password recovery', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'not-an-email' })
      .expect(400);

    expect(authService.forgotPassword).not.toHaveBeenCalled();
  });

  it('completes password recovery with a single-use token', async () => {
    authService.resetPassword.mockResolvedValue(undefined);

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: 'a'.repeat(43), password: 'mật khẩu rất dài và an toàn' })
      .expect(200);

    expect((response.body as { data: { reset: boolean } }).data.reset).toBe(true);
    expect(authService.resetPassword).toHaveBeenCalledWith({
      token: 'a'.repeat(43),
      password: 'mật khẩu rất dài và an toàn',
    });
  });

  it('rejects a weak reset password and an invalid token', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: 'a'.repeat(43), password: 'short' })
      .expect(400);

    expect(authService.resetPassword).not.toHaveBeenCalled();

    authService.resetPassword.mockRejectedValue(
      new AppException(ERROR_CODES.VALIDATION_ERROR, 'Liên kết không hợp lệ', [
        { field: 'token', message: 'Liên kết không hợp lệ' },
      ])
    );

    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: 'a'.repeat(43), password: 'mật khẩu rất dài và an toàn' })
      .expect(400);

    const body = response.body as EnvelopeBody;

    expect(body.error?.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(body.error?.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'token' })])
    );
  });
});
