import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import { PrismaService } from '../../prisma/prisma.service';

import {
  type CreateUserInput,
  normalizeEmail,
  PUBLIC_USER_SELECT,
  type PublicUser,
  type UserCredentials,
} from './user.types';

/**
 * Persistence for the `users` table (DEC-015).
 *
 * Rules enforced here, so callers cannot bypass them:
 * - every read and mutation ignores soft-deleted rows (`deleted_at IS NULL`);
 * - public reads use `PUBLIC_USER_SELECT`, which never includes `password_hash`;
 * - email is normalised before it is queried or stored;
 * - a duplicate email becomes `RESOURCE_CONFLICT` instead of a raw Prisma error.
 */
@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Safe profile projection; soft-deleted accounts are not found. */
  async findPublicById(id: string): Promise<PublicUser | null> {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: PUBLIC_USER_SELECT,
    });
  }

  /** Authentication lookup (P2-04): returns the Argon2id hash, never a public projection. */
  async findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    return this.prisma.user.findFirst({
      where: { email: normalizeEmail(email), deletedAt: null },
      select: { id: true, email: true, passwordHash: true, isActive: true },
    });
  }

  /**
   * Registration uniqueness check. The database unique index also covers soft-deleted
   * accounts, so this count must not filter `deletedAt` or a create could still fail.
   */
  async emailExists(email: string): Promise<boolean> {
    const count = await this.prisma.user.count({ where: { email: normalizeEmail(email) } });

    return count > 0;
  }

  async create(input: CreateUserInput): Promise<PublicUser> {
    const roleNames = input.roleNames ?? [];

    try {
      return await this.prisma.user.create({
        data: {
          email: normalizeEmail(input.email),
          passwordHash: input.passwordHash,
          displayName: input.displayName.trim(),
          // Nested create keeps the account and its role assignment atomic.
          ...(roleNames.length > 0
            ? { roles: { create: roleNames.map((name) => ({ role: { connect: { name } } })) } }
            : {}),
        },
        select: PUBLIC_USER_SELECT,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppException(ERROR_CODES.RESOURCE_CONFLICT, 'Email đã được sử dụng');
      }

      throw error;
    }
  }

  /** Records a successful login; returns false when the account is gone or soft-deleted. */
  async markLogin(userId: string, at: Date = new Date()): Promise<boolean> {
    return this.updateActiveUser(userId, { lastLoginAt: at });
  }

  /** Used by P2-05 (change password) and P2-08 (reset password). */
  async updatePasswordHash(userId: string, passwordHash: string): Promise<boolean> {
    return this.updateActiveUser(userId, { passwordHash });
  }

  /** Self-service profile update (P2-11); unknown fields never reach the database. */
  async updateDisplayName(userId: string, displayName: string): Promise<boolean> {
    return this.updateActiveUser(userId, { displayName: displayName.trim() });
  }

  /** Soft delete (DEC-015): the row is retained and the account is deactivated. */
  async softDelete(userId: string, at: Date = new Date()): Promise<boolean> {
    return this.updateActiveUser(userId, { deletedAt: at, isActive: false });
  }

  private async updateActiveUser(
    userId: string,
    data: Prisma.UserUpdateManyMutationInput
  ): Promise<boolean> {
    const result = await this.prisma.user.updateMany({
      where: { id: userId, deletedAt: null },
      data,
    });

    return result.count > 0;
  }
}
