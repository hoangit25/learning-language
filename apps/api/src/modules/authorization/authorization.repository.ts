import { Injectable } from '@nestjs/common';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

export interface UserAccess {
  roles: string[];
  permissions: string[];
}

/**
 * Reads and writes the approved role/permission model (DEC-016, DEC-017, DEC-022).
 *
 * Only active, non-deleted accounts have effective access. Permission keys are resolved
 * through role permissions, so removing a role immediately removes its permissions.
 */
@Injectable()
export class AuthorizationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAccess(userId: string): Promise<UserAccess> {
    const rows = await this.prisma.userRole.findMany({
      where: { userId, user: { isActive: true, deletedAt: null } },
      select: {
        role: {
          select: {
            name: true,
            permissions: { select: { permission: { select: { key: true } } } },
          },
        },
      },
    });

    const roles = new Set<string>();
    const permissions = new Set<string>();

    for (const row of rows) {
      roles.add(row.role.name);

      for (const mapping of row.role.permissions) {
        permissions.add(mapping.permission.key);
      }
    }

    return {
      roles: [...roles].sort(),
      permissions: [...permissions].sort(),
    };
  }

  async assignRole(userId: string, roleName: string): Promise<boolean> {
    const role = await this.prisma.role.findUnique({
      where: { name: roleName },
      select: { id: true },
    });

    if (!role) {
      throw new AppException(ERROR_CODES.RESOURCE_NOT_FOUND, 'Vai trò không tồn tại');
    }

    const result = await this.prisma.userRole.createMany({
      data: [{ userId, roleId: role.id }],
      skipDuplicates: true,
    });

    return result.count > 0;
  }

  async removeRole(userId: string, roleName: string): Promise<boolean> {
    const role = await this.prisma.role.findUnique({
      where: { name: roleName },
      select: { id: true },
    });

    if (!role) {
      return false;
    }

    const result = await this.prisma.userRole.deleteMany({
      where: { userId, roleId: role.id },
    });

    return result.count > 0;
  }
}
