import type { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';

import { AuthService } from './auth.service';
import { MailService } from './mail.service';
import { PasswordHasher } from './password/password-hasher';
import { PasswordResetTokensRepository } from './password-reset-tokens.repository';
import { RefreshTokensRepository } from './refresh-tokens.repository';

describe('AuthService logout', () => {
  const revokeByHash = jest.fn();
  const revokeAllForUser = jest.fn();
  let service: AuthService;

  beforeEach(() => {
    revokeByHash.mockReset().mockResolvedValue(true);
    revokeAllForUser.mockReset().mockResolvedValue(2);

    service = new AuthService(
      {} as never,
      {} as unknown as PasswordHasher,
      { revokeByHash, revokeAllForUser } as unknown as RefreshTokensRepository,
      {} as unknown as PasswordResetTokensRepository,
      {} as unknown as MailService,
      {} as unknown as JwtService,
      { get: (): undefined => undefined } as unknown as ConfigService
    );
  });

  it('revokes the presented session by hash with the LOGOUT reason', async () => {
    await expect(service.logout('opaque-token')).resolves.toBe(true);

    expect(revokeByHash).toHaveBeenCalledWith(expect.stringMatching(/^[0-9a-f]{64}$/), 'LOGOUT');
    expect(revokeByHash.mock.calls[0][0]).not.toBe('opaque-token');
  });

  it('treats a missing token as an idempotent no-op', async () => {
    await expect(service.logout(null)).resolves.toBe(false);

    expect(revokeByHash).not.toHaveBeenCalled();
  });

  it('reports an already revoked session as false', async () => {
    revokeByHash.mockResolvedValue(false);

    await expect(service.logout('opaque-token')).resolves.toBe(false);
  });

  it('revokes every session of a user with the LOGOUT_ALL reason', async () => {
    await expect(service.logoutAll('u1')).resolves.toBe(2);

    expect(revokeAllForUser).toHaveBeenCalledWith('u1', 'LOGOUT_ALL');
  });
});
