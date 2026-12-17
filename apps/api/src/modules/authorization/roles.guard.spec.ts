import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { AuthorizationService } from './authorization.service';
import { RolesGuard } from './roles.guard';

interface RequestStub {
  auth?: { userId: string };
}

function createContext(request: RequestStub): ExecutionContext {
  const handler = (): void => undefined;
  class ControllerStub {}

  return {
    getHandler: () => handler,
    getClass: () => ControllerStub,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

function createGuard(required: string[] | undefined, getAccess: jest.Mock) {
  const reflector = {
    getAllAndOverride: jest.fn().mockReturnValue(required),
  } as unknown as Reflector;

  return new RolesGuard(reflector, { getAccess } as unknown as AuthorizationService);
}

describe('RolesGuard', () => {
  it('allows endpoints without role metadata', async () => {
    const getAccess = jest.fn();
    const guard = createGuard(undefined, getAccess);

    await expect(guard.canActivate(createContext({}))).resolves.toBe(true);
    expect(getAccess).not.toHaveBeenCalled();
  });

  it('requires an authenticated caller when roles are declared', async () => {
    const guard = createGuard(['ADMIN'], jest.fn());

    const error = await guard.canActivate(createContext({})).catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);
  });

  it('allows a caller holding any of the required roles', async () => {
    const getAccess = jest.fn().mockResolvedValue({ roles: ['CONTENT_REVIEWER'], permissions: [] });
    const guard = createGuard(['ADMIN', 'CONTENT_REVIEWER'], getAccess);

    await expect(guard.canActivate(createContext({ auth: { userId: 'u1' } }))).resolves.toBe(true);
    expect(getAccess).toHaveBeenCalledWith('u1');
  });

  it('denies a caller holding none of the required roles', async () => {
    const getAccess = jest.fn().mockResolvedValue({ roles: ['STUDENT'], permissions: [] });
    const guard = createGuard(['ADMIN'], getAccess);

    const error = await guard
      .canActivate(createContext({ auth: { userId: 'u1' } }))
      .catch((thrown: unknown) => thrown);

    expect((error as AppException).code).toBe(ERROR_CODES.PERMISSION_DENIED);
  });
});
