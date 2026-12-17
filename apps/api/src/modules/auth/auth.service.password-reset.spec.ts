import { createHash } from 'node:crypto';

import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import type { UsersRepository } from '../users/users.repository';

import { AuthService } from './auth.service';
import { MailService } from './mail.service';
import type { PasswordHasher } from './password/password-hasher';
import type { PasswordResetTokensRepository } from './password-reset-tokens.repository';
import type { RefreshTokensRepository } from './refresh-tokens.repository';

const configValues: Record<string, string> = {
  PASSWORD_RESET_TOKEN_TTL: '15m',
  APP_URL: 'http://localhost:3000/',
};

interface Mocks {
  users: { findCredentialsByEmail: jest.Mock };
  hasher: { hash: jest.Mock };
  reset: {
    invalidateActiveForUser: jest.Mock;
    create: jest.Mock;
    findValidByHash: jest.Mock;
    resetPassword: jest.Mock;
  };
  mail: { sendPasswordReset: jest.Mock };
}

describe('AuthService password recovery', () => {
  let mocks: Mocks;
  let service: AuthService;

  beforeEach(() => {
    mocks = {
      users: {
        findCredentialsByEmail: jest.fn().mockResolvedValue({
          id: 'u1',
          email: 'lan@example.com',
          passwordHash: 'stored-hash',
          isActive: true,
        }),
      },
      hasher: { hash: jest.fn().mockResolvedValue('new-argon2id') },
      reset: {
        invalidateActiveForUser: jest.fn().mockResolvedValue(1),
        create: jest.fn().mockResolvedValue({ id: 't1' }),
        findValidByHash: jest.fn().mockResolvedValue({
          id: 't1',
          userId: 'u1',
          user: { isActive: true, deletedAt: null },
        }),
        resetPassword: jest.fn().mockResolvedValue(true),
      },
      mail: { sendPasswordReset: jest.fn().mockResolvedValue(true) },
    };

    service = new AuthService(
      mocks.users as unknown as UsersRepository,
      mocks.hasher as unknown as PasswordHasher,
      {} as unknown as RefreshTokensRepository,
      mocks.reset as unknown as PasswordResetTokensRepository,
      mocks.mail as unknown as MailService,
      {} as unknown as JwtService,
      {
        get: (key: string): string | undefined => configValues[key],
      } as unknown as ConfigService
    );
  });

  describe('forgotPassword', () => {
    it('sends one hashed 15-minute token for an active account', async () => {
      await service.forgotPassword({ email: ' Lan@Example.com ' });

      expect(mocks.users.findCredentialsByEmail).toHaveBeenCalledWith(' Lan@Example.com ');
      expect(mocks.reset.invalidateActiveForUser).toHaveBeenCalledWith('u1', expect.any(Date));
      expect(mocks.reset.create).toHaveBeenCalledTimes(1);

      const created = mocks.reset.create.mock.calls[0][0] as {
        userId: string;
        tokenHash: string;
        expiresAt: Date;
      };

      expect(created.userId).toBe('u1');
      expect(created.tokenHash).toMatch(/^[0-9a-f]{64}$/);
      expect(created.expiresAt.getTime() - Date.now()).toBeGreaterThan(13 * 60_000);
      expect(created.expiresAt.getTime() - Date.now()).toBeLessThan(16 * 60_000);

      const sent = mocks.mail.sendPasswordReset.mock.calls[0][0] as {
        to: string;
        resetUrl: string;
        expiresInMinutes: number;
      };

      expect(sent.to).toBe('lan@example.com');
      expect(sent.expiresInMinutes).toBe(15);
      expect(sent.resetUrl.startsWith('http://localhost:3000/reset-password?token=')).toBe(true);

      const token = decodeURIComponent(sent.resetUrl.split('token=')[1]);
      expect(created.tokenHash).toBe(createHash('sha256').update(token).digest('hex'));
      expect(sent.resetUrl).not.toContain(created.tokenHash);
    });

    it('stays silent for unknown and inactive accounts', async () => {
      mocks.users.findCredentialsByEmail.mockResolvedValue(null);

      await expect(
        service.forgotPassword({ email: 'nobody@example.com' })
      ).resolves.toBeUndefined();
      expect(mocks.reset.create).not.toHaveBeenCalled();
      expect(mocks.mail.sendPasswordReset).not.toHaveBeenCalled();

      mocks.users.findCredentialsByEmail.mockResolvedValue({
        id: 'u1',
        email: 'x@example.com',
        passwordHash: 'h',
        isActive: false,
      });

      await expect(service.forgotPassword({ email: 'x@example.com' })).resolves.toBeUndefined();
      expect(mocks.reset.create).not.toHaveBeenCalled();
    });

    it('does not fail the request when email delivery fails', async () => {
      mocks.mail.sendPasswordReset.mockRejectedValue(new Error('smtp down'));

      await expect(service.forgotPassword({ email: 'lan@example.com' })).resolves.toBeUndefined();

      expect(mocks.reset.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('resetPassword', () => {
    const input = { token: 'a'.repeat(43), password: 'mật khẩu rất dài và an toàn' };

    it('hashes the new password and completes the reset', async () => {
      await service.resetPassword(input);

      expect(mocks.reset.findValidByHash).toHaveBeenCalledWith(
        expect.stringMatching(/^[0-9a-f]{64}$/)
      );
      expect(mocks.hasher.hash).toHaveBeenCalledWith(input.password);
      expect(mocks.reset.resetPassword).toHaveBeenCalledWith({
        tokenId: 't1',
        userId: 'u1',
        passwordHash: 'new-argon2id',
        at: expect.any(Date),
      });
    });

    it('rejects a weak password before touching the token', async () => {
      const error = await service
        .resetPassword({ ...input, password: 'short' })
        .catch((thrown: unknown) => thrown);

      expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
      expect((error as AppException).details?.[0]?.field).toBe('password');
      expect(mocks.reset.findValidByHash).not.toHaveBeenCalled();
    });

    const invalidTokens: Array<[string, unknown]> = [
      ['an unknown token', null],
      [
        'an inactive account',
        { id: 't1', userId: 'u1', user: { isActive: false, deletedAt: null } },
      ],
      [
        'a deleted account',
        { id: 't1', userId: 'u1', user: { isActive: true, deletedAt: new Date() } },
      ],
    ];

    it.each(invalidTokens)('rejects %s with a generic token error', async (_label, record) => {
      mocks.reset.findValidByHash.mockResolvedValue(record);

      const error = await service.resetPassword(input).catch((thrown: unknown) => thrown);

      expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
      expect((error as AppException).details?.[0]?.field).toBe('token');
      expect(mocks.hasher.hash).not.toHaveBeenCalled();
    });

    it('rejects when the token is consumed between the read and the transaction', async () => {
      mocks.reset.resetPassword.mockResolvedValue(false);

      const error = await service.resetPassword(input).catch((thrown: unknown) => thrown);

      expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
      expect((error as AppException).details?.[0]?.field).toBe('token');
    });

    it('propagates unexpected database failures', async () => {
      mocks.reset.findValidByHash.mockRejectedValue(new Error('db down'));

      await expect(service.resetPassword(input)).rejects.toThrow('db down');
    });
  });
});
