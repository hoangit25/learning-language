import { createHash, randomUUID } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/setup-app';

type Headers = Record<string, string | string[] | undefined>;

function cookieHeader(name: string, headers: Headers): string {
  const raw = headers['set-cookie'];
  const entries = raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
  const entry = entries.find((value) => value.startsWith(`${name}=`));

  if (!entry) {
    throw new Error(`Cookie ${name} was not set`);
  }

  return entry.split(';')[0];
}

const password = 'mật khẩu rất dài và an toàn';
const newPassword = 'mật khẩu mới rất dài và an toàn';

describe('Auth E2E (real database)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const createdEmails: string[] = [];

  const userEmail = `e2e.${randomUUID()}@example.com`;
  createdEmails.push(userEmail);

  let userId = '';
  let accessToken = '';
  let loginRefreshCookie = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app, { apiPrefix: 'api/v1', corsOrigins: ['http://localhost:3000'] });
    await app.init();

    prisma = new PrismaClient();
  });

  afterAll(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    }

    await prisma.$disconnect();
    await app.close();
  });

  it('registers an account once and rejects a duplicate with a generic conflict', async () => {
    const registration = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: ` ${userEmail.toUpperCase()} `, password, displayName: 'E2E Lan' })
      .expect(201);

    const user = (registration.body as { data: { user: Record<string, unknown> } }).data.user;

    userId = String(user.id);
    expect(user.email).toBe(userEmail);
    expect(user.displayName).toBe('E2E Lan');
    expect(JSON.stringify(registration.body)).not.toContain('passwordHash');

    const duplicate = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email: userEmail, password, displayName: 'Khác' })
      .expect(409);

    expect((duplicate.body as { error: { code: string; message: string } }).error.code).toBe(
      'RESOURCE_CONFLICT'
    );
    expect((duplicate.body as { error: { message: string } }).error.message).not.toContain(
      userEmail
    );
  });

  it('rejects wrong credentials and logs in with an access token plus a refresh cookie', async () => {
    const wrong = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: userEmail, password: 'sai mật khẩu hoàn toàn' })
      .expect(401);

    expect((wrong.body as { error: { code: string } }).error.code).toBe('INVALID_CREDENTIALS');

    const unknown = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: `nobody.${randomUUID()}@example.com`, password })
      .expect(401);

    expect((unknown.body as { error: { message: string } }).error.message).toBe(
      (wrong.body as { error: { message: string } }).error.message
    );

    const success = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: userEmail, password })
      .expect(200);

    accessToken = String((success.body as { data: { accessToken: string } }).data.accessToken);
    loginRefreshCookie = cookieHeader('refresh_token', success.headers as Headers);

    expect(accessToken.split('.')).toHaveLength(3);
    expect(JSON.stringify(success.body)).not.toContain(loginRefreshCookie.split('=')[1]);
  });

  it('reads and updates the authenticated profile', async () => {
    const me = await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .set('authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect((me.body as { data: { email: string } }).data.email).toBe(userEmail);

    const updated = await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('authorization', `Bearer ${accessToken}`)
      .send({ displayName: '  E2E Lan mới  ' })
      .expect(200);

    expect((updated.body as { data: { displayName: string } }).data.displayName).toBe(
      'E2E Lan mới'
    );

    await request(app.getHttpServer()).get('/api/v1/users/me').expect(401);

    await request(app.getHttpServer())
      .patch('/api/v1/users/me')
      .set('authorization', `Bearer ${accessToken}`)
      .send({ displayName: 'Lan', roles: ['SUPER_ADMIN'] })
      .expect(400);
  });

  it('rotates the refresh token and revokes the whole family on reuse', async () => {
    const first = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('cookie', loginRefreshCookie)
      .expect(200);

    const rotatedCookie = cookieHeader('refresh_token', first.headers as Headers);
    expect(rotatedCookie).not.toBe(loginRefreshCookie);

    const reuse = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('cookie', loginRefreshCookie)
      .expect(401);

    expect((reuse.body as { error: { code: string } }).error.code).toBe('SESSION_EXPIRED');

    // Reuse detection killed the family, so the rotated token is refused as well.
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('cookie', rotatedCookie)
      .expect(401);

    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: userEmail, password })
      .expect(200);

    accessToken = String((login.body as { data: { accessToken: string } }).data.accessToken);
    loginRefreshCookie = cookieHeader('refresh_token', login.headers as Headers);
  });

  it('logs out idempotently and revokes every session with the access token', async () => {
    const first = await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('cookie', loginRefreshCookie)
      .expect(200);

    expect((first.body as { data: { revoked: boolean } }).data.revoked).toBe(true);

    const second = await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('cookie', loginRefreshCookie)
      .expect(200);

    expect((second.body as { data: { revoked: boolean } }).data.revoked).toBe(false);

    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: userEmail, password })
      .expect(200);

    accessToken = String((login.body as { data: { accessToken: string } }).data.accessToken);
    const otherCookie = cookieHeader('refresh_token', login.headers as Headers);

    const all = await request(app.getHttpServer())
      .post('/api/v1/auth/logout-all')
      .set('authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect((all.body as { data: { revoked: number } }).data.revoked).toBeGreaterThanOrEqual(1);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('cookie', otherCookie)
      .expect(401);

    await request(app.getHttpServer()).post('/api/v1/auth/logout-all').expect(401);
  });

  it('completes password recovery without revealing whether the account exists', async () => {
    const known = await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: userEmail })
      .expect(200);

    const unknown = await request(app.getHttpServer())
      .post('/api/v1/auth/forgot-password')
      .send({ email: `nobody.${randomUUID()}@example.com` })
      .expect(200);

    expect((unknown.body as { data: unknown }).data).toEqual(
      (known.body as { data: unknown }).data
    );

    const token = `e2e-manual-reset-${randomUUID()}`;
    const tokenHash = createHash('sha256').update(token).digest('hex');

    await prisma.passwordResetToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt: new Date(Date.now() + 15 * 60_000),
      },
    });

    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token, password: newPassword })
      .expect(200);

    // Single-use token and revoked sessions: the old password no longer works.
    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token, password: newPassword })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: userEmail, password })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: userEmail, password: newPassword })
      .expect(200);
  });
});
