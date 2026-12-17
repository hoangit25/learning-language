import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'authorization:permissions';
export const ROLES_KEY = 'authorization:roles';

/**
 * Declares the permissions an endpoint requires. The guard that reads this metadata is
 * implemented in P2-10; keeping the decorators in the model module lets controllers declare
 * their contract before the guard exists.
 */
export const RequirePermissions = (...permissions: string[]): MethodDecorator & ClassDecorator =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const RequireRoles = (...roles: string[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
