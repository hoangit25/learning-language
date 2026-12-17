import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import type { PublicUser } from '../users/user.types';
import { UsersRepository } from '../users/users.repository';

import { AuthService } from './auth.service';
import { MailService } from './mail.service';
import { PasswordHasher } from './password/password-hasher';
import { PasswordResetTokensRepository } from './password-reset-tokens.repository';
import { RefreshTokensRepository } from './refresh-tokens.repository';

const publicUser: PublicUser = {
  id: 'u1',
  email: 'lan@example.com',
  displayName: 'Lan',
  isActive: true,
  lastLoginAt: null,
  createdAt: new Date('2026-12-17T00:00:00.000Z'),
  updatedAt: new Date('2026-12-17T00:00:00.000Z'),
};

const credentials = {
  id: 'u1',
  email: 'lan@example.com',
  passwordHash: 'stored-argon2id-hash',
  isActive: true,
};

const loginInput = { email: 'lan@example.com', password: 'mật khẩu rất dài và an toàn' };
const loginContext = { userAgent: 'jest-agent', ipAddress: '127.0.0.1' };

const configValues: Record<string, string> = {
  JWT_ACCESS_TOKEN_TTL: '15m',
  JWT_REFRESH_TOKEN_TTL: '7d',
  NODE_ENV: 'test',
};

interface UsersMock {
  findCredentialsByEmail: jest.Mock;
  findPublicById: jest.Mock;
  markLogin: jest.Mock;
}

interface Mocks {
  users: UsersMock;
  hasher: { hash: jest.Mock; verify: jest.Mock };
  refreshTokens: { create: jest.Mock; enforceFamilyLimit: jest.Mock };
  jwt: { signAsync: jest.Mock };
}

describe('AuthService.login', () => {
  let mocks: Mocks;
  let service: AuthService;

  beforeEach(() => {
    mocks = {
      users: {
        findCredentialsByEmail: jest.fn().mockResolvedValue(credentials),
        findPublicById: jest.fn().mockResolvedValue(publicUser),
        markLogin: jest.fn().mockResolvedValue(true),
      },
      hasher: { hash: jest.fn(), verify: jest.fn().mockResolvedValue(true) },
      refreshTokens: {
        create: jest.fn().mockResolvedValue({ id: 's1', familyId: 'f1' }),
        enforceFamilyLimit: jest.fn().mockResolvedValue(0),
      },
      jwt: { signAsync: jest.fn().mockResolvedValue('access-token') },
    };

    service = new AuthService(
      mocks.users as unknown as UsersRepository,
      mocks.hasher as unknown as PasswordHasher,
      mocks.refreshTokens as unknown as RefreshTokensRepository,
      {} as unknown as PasswordResetTokensRepository,
      {} as unknown as MailService,
      mocks.jwt as unknown as JwtService,
      {
        get: (key: string): string | undefined => configValues[key],
      } as unknown as ConfigService
    );
  });

  it('verifies the hash and starts a session with an access JWT and a hashed refresh token', async () => {
    const result = await service.login(loginInput, loginContext);

    expect(mocks.hasher.verify).toHaveBeenCalledWith(credentials.passwordHash, loginInput.password);
    expect(mocks.jwt.signAsync).toHaveBeenCalledWith({ sub: 'u1' }, { expiresIn: '15m' });
    expect(mocks.users.markLogin).toHaveBeenCalledWith('u1', expect.any(Date));

    const stored = mocks.refreshTokens.create.mock.calls[0][0] as {
      userId: string;
      tokenHash: string;
      expiresAt: Date;
      userAgent: string | null;
      ipAddress: string | null;
    };

    expect(stored.userId).toBe('u1');
    expect(stored.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(stored.tokenHash).not.toBe(result.refreshToken);
    expect(stored.userAgent).toBe('jest-agent');
    expect(stored.ipAddress).toBe('127.0.0.1');
    expect(result.accessToken).toBe('access-token');
    expect(result.expiresIn).toBe(900);
    expect(result.refreshToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(stored.expiresAt.getTime() - Date.now()).toBeGreaterThan(6.9 * 86_400_000);
    expect(result.user.lastLoginAt).toBeInstanceOf(Date);
    expect(JSON.stringify(result.user)).not.toContain('stored-argon2id-hash');
    expect(mocks.refreshTokens.enforceFamilyLimit).toHaveBeenCalledWith('u1', 5);
  });

  it('truncates a long user agent and keeps a missing IP null', async () => {
    await service.login(loginInput, { userAgent: 'a'.repeat(600), ipAddress: null });

    const stored = mocks.refreshTokens.create.mock.calls[0][0] as {
      userAgent: string | null;
      ipAddress: string | null;
    };

    expect(stored.userAgent).toHaveLength(512);
    expect(stored.ipAddress).toBeNull();
  });

  it('verifies a dummy hash for unknown emails and returns INVALID_CREDENTIALS', async () => {
    mocks.users.findCredentialsByEmail.mockResolvedValue(null);
    mocks.hasher.verify.mockResolvedValue(false);

    const error = await service.login(loginInput, loginContext).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.INVALID_CREDENTIALS);
    expect((error as AppException).status).toBe(401);
    expect((error as AppException).message).toBe('Email hoặc mật khẩu không đúng');
    expect(mocks.hasher.verify).toHaveBeenCalledWith(
      expect.stringMatching(/^\$argon2id\$/),
      loginInput.password
    );
    expect(mocks.jwt.signAsync).not.toHaveBeenCalled();
    expect(mocks.refreshTokens.create).not.toHaveBeenCalled();
    expect(mocks.users.markLogin).not.toHaveBeenCalled();
  });

  const failureScenarios: Array<
    [string, { verify: boolean; credentials: () => typeof credentials }]
  > = [
    ['a wrong password', { verify: false, credentials: () => credentials }],
    [
      'an inactive account',
      { verify: true, credentials: () => ({ ...credentials, isActive: false }) },
    ],
  ];

  it.each(failureScenarios)('returns INVALID_CREDENTIALS for %s', async (_label, scenario) => {
    mocks.hasher.verify.mockResolvedValue(scenario.verify);
    mocks.users.findCredentialsByEmail.mockResolvedValue(scenario.credentials());

    const error = await service.login(loginInput, loginContext).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.INVALID_CREDENTIALS);
    expect(mocks.jwt.signAsync).not.toHaveBeenCalled();
    expect(mocks.refreshTokens.create).not.toHaveBeenCalled();
  });

  it('does not issue tokens when the profile vanishes or the login stamp fails', async () => {
    mocks.users.findPublicById.mockResolvedValueOnce(null);

    const missing = await service
      .login(loginInput, loginContext)
      .catch((thrown: unknown) => thrown);

    expect((missing as AppException).code).toBe(ERROR_CODES.INVALID_CREDENTIALS);

    mocks.users.markLogin.mockResolvedValue(false);

    const stampFailed = await service
      .login(loginInput, loginContext)
      .catch((thrown: unknown) => thrown);

    expect((stampFailed as AppException).code).toBe(ERROR_CODES.INVALID_CREDENTIALS);
    expect(mocks.refreshTokens.create).not.toHaveBeenCalled();
  });

  it('propagates unexpected database failures', async () => {
    mocks.users.findCredentialsByEmail.mockRejectedValue(new Error('db down'));

    await expect(service.login(loginInput, loginContext)).rejects.toThrow('db down');
  });
});
