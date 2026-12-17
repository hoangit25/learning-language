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

interface UsersMock {
  create: jest.Mock;
}

interface HasherMock {
  hash: jest.Mock;
  verify: jest.Mock;
}

const publicUser: PublicUser = {
  id: 'u1',
  email: 'lan@example.com',
  displayName: 'Lan',
  isActive: true,
  lastLoginAt: null,
  createdAt: new Date('2026-12-17T00:00:00.000Z'),
  updatedAt: new Date('2026-12-17T00:00:00.000Z'),
};

const validInput = {
  email: 'Lan@Example.com',
  password: 'mật khẩu rất dài và an toàn',
  displayName: 'Lan',
};

describe('AuthService.register', () => {
  let users: UsersMock;
  let hasher: HasherMock;
  let service: AuthService;

  beforeEach(() => {
    users = { create: jest.fn().mockResolvedValue(publicUser) };
    hasher = { hash: jest.fn().mockResolvedValue('argon2id-hash'), verify: jest.fn() };
    service = new AuthService(
      users as unknown as UsersRepository,
      hasher as unknown as PasswordHasher,
      { create: jest.fn() } as unknown as RefreshTokensRepository,
      {} as unknown as PasswordResetTokensRepository,
      {} as unknown as MailService,
      { signAsync: jest.fn() } as unknown as JwtService,
      { get: (): undefined => undefined } as unknown as ConfigService
    );
  });

  it('hashes the password, assigns STUDENT and returns the public projection', async () => {
    const result = await service.register(validInput);

    expect(hasher.hash).toHaveBeenCalledWith(validInput.password);
    expect(users.create).toHaveBeenCalledWith({
      email: validInput.email,
      passwordHash: 'argon2id-hash',
      displayName: validInput.displayName,
      roleNames: ['STUDENT'],
    });
    expect(result).toEqual(publicUser);
    expect(JSON.stringify(result)).not.toContain('argon2id-hash');
    expect(JSON.stringify(result)).not.toContain(validInput.password);
  });

  it('rejects a weak password before hashing or writing anything', async () => {
    const error = await service
      .register({ ...validInput, password: 'short' })
      .catch((thrown: unknown) => thrown);

    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect((error as AppException).details?.[0]?.field).toBe('password');
    expect(hasher.hash).not.toHaveBeenCalled();
    expect(users.create).not.toHaveBeenCalled();
  });

  it('hides duplicate-email evidence behind a generic conflict message', async () => {
    users.create.mockRejectedValue(
      new AppException(ERROR_CODES.RESOURCE_CONFLICT, 'Email đã được sử dụng')
    );

    const error = await service.register(validInput).catch((thrown: unknown) => thrown);

    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).code).toBe(ERROR_CODES.RESOURCE_CONFLICT);
    expect((error as AppException).status).toBe(409);
    expect((error as AppException).message).toBe(
      'Không thể tạo tài khoản với thông tin đã cung cấp'
    );
    expect((error as AppException).message).not.toContain('Email');
  });

  it('rethrows unexpected failures instead of turning them into conflicts', async () => {
    users.create.mockRejectedValue(new Error('connection reset'));

    await expect(service.register(validInput)).rejects.toThrow('connection reset');
  });
});
