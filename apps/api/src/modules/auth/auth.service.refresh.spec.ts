import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import type { UsersRepository } from '../users/users.repository';

import { AuthService } from './auth.service';
import { MailService } from './mail.service';
import type { PasswordHasher } from './password/password-hasher';
import { PasswordResetTokensRepository } from './password-reset-tokens.repository';
import type { RefreshTokensRepository } from './refresh-tokens.repository';

const future = new Date(Date.now() + 86_400_000);
const context = { userAgent: 'jest-agent', ipAddress: '127.0.0.1' };

const configValues: Record<string, string> = {
  JWT_ACCESS_TOKEN_TTL: '15m',
  JWT_REFRESH_TOKEN_TTL: '7d',
};

interface RefreshRecord {
  id: string;
  userId: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  user: { isActive: boolean; deletedAt: Date | null };
}

const activeRecord: RefreshRecord = {
  id: 's1',
  userId: 'u1',
  familyId: 'f1',
  expiresAt: future,
  revokedAt: null,
  user: { isActive: true, deletedAt: null },
};

describe('AuthService.refresh', () => {
  let findByHash: jest.Mock;
  let rotate: jest.Mock;
  let revokeFamily: jest.Mock;
  let signAsync: jest.Mock;
  let service: AuthService;

  beforeEach(() => {
    findByHash = jest.fn().mockResolvedValue(activeRecord);
    rotate = jest.fn().mockResolvedValue({ id: 's2', familyId: 'f1' });
    revokeFamily = jest.fn().mockResolvedValue(1);
    signAsync = jest.fn().mockResolvedValue('access-token');

    service = new AuthService(
      {} as unknown as UsersRepository,
      {} as unknown as PasswordHasher,
      { findByHash, rotate, revokeFamily } as unknown as RefreshTokensRepository,
      {} as unknown as PasswordResetTokensRepository,
      {} as unknown as MailService,
      { signAsync } as unknown as JwtService,
      {
        get: (key: string): string | undefined => configValues[key],
      } as unknown as ConfigService
    );
  });

  it('rotates a live session into a successor in the same family', async () => {
    const result = await service.refresh('old-token', context);

    expect(findByHash).toHaveBeenCalledWith(expect.stringMatching(/^[0-9a-f]{64}$/));
    expect(findByHash.mock.calls[0][0]).not.toBe('old-token');
    expect(signAsync).toHaveBeenCalledWith({ sub: 'u1' }, { expiresIn: '15m' });

    const rotation = rotate.mock.calls[0][0] as {
      currentId: string;
      userId: string;
      familyId: string;
      tokenHash: string;
      expiresAt: Date;
      userAgent: string | null;
      ipAddress: string | null;
    };

    expect(rotation.currentId).toBe('s1');
    expect(rotation.userId).toBe('u1');
    expect(rotation.familyId).toBe('f1');
    expect(rotation.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(rotation.tokenHash).not.toBe(result.refreshToken);
    expect(rotation.userAgent).toBe('jest-agent');
    expect(rotation.ipAddress).toBe('127.0.0.1');
    expect(rotation.expiresAt.getTime() - Date.now()).toBeGreaterThan(6.9 * 86_400_000);

    expect(result.accessToken).toBe('access-token');
    expect(result.expiresIn).toBe(900);
    expect(result.refreshToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('refuses a missing refresh token without touching the database', async () => {
    const error = await service.refresh(null, context).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.SESSION_EXPIRED);
    expect(findByHash).not.toHaveBeenCalled();
  });

  it('refuses an unknown token', async () => {
    findByHash.mockResolvedValue(null);

    const error = await service.refresh('unknown', context).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.SESSION_EXPIRED);
    expect(rotate).not.toHaveBeenCalled();
  });

  const invalidRecords: Array<[string, RefreshRecord]> = [
    ['an expired token', { ...activeRecord, expiresAt: new Date(Date.now() - 1000) }],
    ['an inactive account', { ...activeRecord, user: { isActive: false, deletedAt: null } }],
    [
      'a soft-deleted account',
      { ...activeRecord, user: { isActive: true, deletedAt: new Date() } },
    ],
  ];

  it.each(invalidRecords)('refuses %s', async (_label, record) => {
    findByHash.mockResolvedValue(record);

    const error = await service.refresh('token', context).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.SESSION_EXPIRED);
    expect(rotate).not.toHaveBeenCalled();
    expect(signAsync).not.toHaveBeenCalled();
    expect(revokeFamily).not.toHaveBeenCalled();
  });

  it('revokes the whole family when a consumed token is presented again', async () => {
    findByHash.mockResolvedValue({
      ...activeRecord,
      revokedAt: new Date('2026-12-17T03:00:00.000Z'),
    });

    const error = await service
      .refresh('replayed-token', context)
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.SESSION_EXPIRED);
    expect(revokeFamily).toHaveBeenCalledWith('f1', 'REUSE_DETECTED');
    expect(rotate).not.toHaveBeenCalled();
    expect(signAsync).not.toHaveBeenCalled();
  });

  it('still refuses an already detected reuse without issuing tokens', async () => {
    findByHash.mockResolvedValue({ ...activeRecord, revokedAt: new Date() });
    revokeFamily.mockResolvedValue(0);

    const error = await service
      .refresh('replayed-token', context)
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.SESSION_EXPIRED);
    expect(revokeFamily).toHaveBeenCalledWith('f1', 'REUSE_DETECTED');
  });

  it('refuses when a concurrent request consumed the token first', async () => {
    rotate.mockResolvedValue(null);

    const error = await service.refresh('token', context).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.SESSION_EXPIRED);
  });

  it('propagates unexpected database failures', async () => {
    findByHash.mockRejectedValue(new Error('db down'));

    await expect(service.refresh('token', context)).rejects.toThrow('db down');
  });
});
