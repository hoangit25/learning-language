import { Injectable } from '@nestjs/common';

import { AuthorizationRepository, type UserAccess } from './authorization.repository';

/**
 * Application-facing role/permission API. Guards (P2-10) and admin endpoints use this
 * service instead of reading the join tables directly.
 */
@Injectable()
export class AuthorizationService {
  constructor(private readonly repository: AuthorizationRepository) {}

  getAccess(userId: string): Promise<UserAccess> {
    return this.repository.findAccess(userId);
  }

  async hasPermission(userId: string, permission: string): Promise<boolean> {
    const access = await this.repository.findAccess(userId);

    return access.permissions.includes(permission);
  }

  /** All listed permissions must be held. An empty requirement is satisfied. */
  async hasAllPermissions(userId: string, permissions: readonly string[]): Promise<boolean> {
    if (permissions.length === 0) {
      return true;
    }

    const access = await this.repository.findAccess(userId);

    return permissions.every((permission) => access.permissions.includes(permission));
  }

  /** Any listed permission grants access. An empty requirement is denied by default. */
  async hasAnyPermission(userId: string, permissions: readonly string[]): Promise<boolean> {
    if (permissions.length === 0) {
      return false;
    }

    const access = await this.repository.findAccess(userId);

    return permissions.some((permission) => access.permissions.includes(permission));
  }

  assignRole(userId: string, roleName: string): Promise<boolean> {
    return this.repository.assignRole(userId, roleName);
  }

  removeRole(userId: string, roleName: string): Promise<boolean> {
    return this.repository.removeRole(userId, roleName);
  }
}
