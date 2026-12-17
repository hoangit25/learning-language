import type { ExecutionContext } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { AccessTokenGuard } from './access-token.guard';

interface RequestStub {
  authorization?: string;
  auth?: { userId: string };
  header(name: string): string | undefined;
}

function createRequest(authorization?: string): RequestStub {
  return {
    authorization,
    header: (name: string): string | undefined =>
      name === 'authorization' ? authorization : undefined,
  } as RequestStub;
}

function createContext(request: RequestStub): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('AccessTokenGuard', () => {
  let verifyAsync: jest.Mock;
  let guard: AccessTokenGuard;

  beforeEach(() => {
    verifyAsync = jest.fn();
    guard = new AccessTokenGuard({ verifyAsync } as unknown as JwtService);
  });

  it('accepts a valid bearer token and exposes the user id', async () => {
    verifyAsync.mockResolvedValue({ sub: 'u1' });
    const request = createRequest('Bearer good-token');

    await expect(guard.canActivate(createContext(request))).resolves.toBe(true);

    expect(request.auth).toEqual({ userId: 'u1' });
    expect(verifyAsync).toHaveBeenCalledWith('good-token', {
      issuer: 'polyglot-academy',
      audience: 'polyglot-academy-users',
    });
  });

  it.each([undefined, '', 'Basic abc', 'Bearer'])(
    'rejects a missing or malformed Authorization header (%s)',
    async (authorization) => {
      const error = await guard
        .canActivate(createContext(createRequest(authorization)))
        .catch((thrown: unknown) => thrown);

      expect(error).toBeInstanceOf(AppException);
      expect((error as AppException).code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);
      expect(verifyAsync).not.toHaveBeenCalled();
    }
  );

  it('reports an expired token as SESSION_EXPIRED', async () => {
    const expired = new Error('jwt expired');
    expired.name = 'TokenExpiredError';
    verifyAsync.mockRejectedValue(expired);

    const error = await guard
      .canActivate(createContext(createRequest('Bearer expired-token')))
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.SESSION_EXPIRED);
  });

  it('rejects an invalid signature as AUTHENTICATION_REQUIRED', async () => {
    verifyAsync.mockRejectedValue(new Error('invalid signature'));

    const error = await guard
      .canActivate(createContext(createRequest('Bearer bad-token')))
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);
  });

  it('rejects a token without a usable subject', async () => {
    verifyAsync.mockResolvedValue({});

    const error = await guard
      .canActivate(createContext(createRequest('Bearer token')))
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);
  });
});
