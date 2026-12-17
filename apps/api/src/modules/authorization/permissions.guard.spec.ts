import type { ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';

import { AuthorizationService } from './authorization.service';
import { PermissionsGuard } from './permissions.guard';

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

function createGuard(required: string[] | undefined, hasAllPermissions: jest.Mock) {
  const reflector = {
    getAllAndOverride: jest.fn().mockReturnValue(required),
  } as unknown as Reflector;

  const authorization = { hasAllPermissions } as unknown as AuthorizationService;

  return new PermissionsGuard(reflector, authorization);
}

describe('PermissionsGuard', () => {
  it('allows endpoints without permission metadata without touching the database', async () => {
    const hasAllPermissions = jest.fn();
    const guard = createGuard(undefined, hasAllPermissions);

    await expect(guard.canActivate(createContext({}))).resolves.toBe(true);
    expect(hasAllPermissions).not.toHaveBeenCalled();
  });

  it('requires an authenticated caller when permissions are declared', async () => {
    const hasAllPermissions = jest.fn();
    const guard = createGuard(['user.read.any'], hasAllPermissions);

    const error = await guard.canActivate(createContext({})).catch((thrown: unknown) => thrown);

    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);
    expect(hasAllPermissions).not.toHaveBeenCalled();
  });

  it('denies a caller without every required permission', async () => {
    const hasAllPermissions = jest.fn().mockResolvedValue(false);
    const guard = createGuard(['user.read.any', 'role.manage'], hasAllPermissions);

    const error = await guard
      .canActivate(createContext({ auth: { userId: 'u1' } }))
      .catch((thrown: unknown) => thrown);

    expect(error).toBeInstanceOf(AppException);
    expect((error as AppException).code).toBe(ERROR_CODES.PERMISSION_DENIED);
    expect((error as AppException).status).toBe(403);
    expect(hasAllPermissions).toHaveBeenCalledWith('u1', ['user.read.any', 'role.manage']);
  });

  it('allows a caller holding every required permission', async () => {
    const hasAllPermissions = jest.fn().mockResolvedValue(true);
    const guard = createGuard(['user.read.any'], hasAllPermissions);

    await expect(guard.canActivate(createContext({ auth: { userId: 'u1' } }))).resolves.toBe(true);
  });
});
