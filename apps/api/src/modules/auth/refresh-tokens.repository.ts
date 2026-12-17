import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

export interface CreateRefreshTokenInput {
  userId: string;
  /** SHA-256 hex digest; the plaintext token is never passed here. */
  tokenHash: string;
  expiresAt: Date;
  userAgent: string | null;
  ipAddress: string | null;
  familyId?: string;
  parentTokenId?: string | null;
}

export interface RefreshTokenRecord {
  id: string;
  userId: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  user: { isActive: boolean; deletedAt: Date | null };
}

export interface RotateRefreshTokenInput {
  currentId: string;
  userId: string;
  familyId: string;
  /** SHA-256 hex digest of the new plaintext token. */
  tokenHash: string;
  expiresAt: Date;
  userAgent: string | null;
  ipAddress: string | null;
}

/**
 * Persistence for issued sessions (DEC-018). Login starts a new family (the database
 * generates `family_id`); rotation reuses the family and links the parent token.
 */
@Injectable()
export class RefreshTokensRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateRefreshTokenInput): Promise<{ id: string; familyId: string }> {
    return this.prisma.refreshToken.create({
      data: {
        userId: input.userId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
        userAgent: input.userAgent,
        ipAddress: input.ipAddress,
        ...(input.familyId ? { familyId: input.familyId } : {}),
        ...(input.parentTokenId ? { parentTokenId: input.parentTokenId } : {}),
      },
      select: { id: true, familyId: true },
    });
  }

  /** Session lookup for refresh; includes the owner state so it can be re-checked. */
  async findByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    return this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        familyId: true,
        expiresAt: true,
        revokedAt: true,
        user: { select: { isActive: true, deletedAt: true } },
      },
    });
  }

  /**
   * Consumes the current token and creates its successor atomically. Returns null when
   * another request already consumed the token (concurrent refresh), so the caller can
   * refuse instead of issuing two sessions.
   */
  async rotate(
    input: RotateRefreshTokenInput,
    at: Date = new Date()
  ): Promise<{ id: string; familyId: string } | null> {
    return this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.refreshToken.updateMany({
        where: { id: input.currentId, revokedAt: null },
        data: { revokedAt: at, revokedReason: 'ROTATED' },
      });

      if (consumed.count === 0) {
        return null;
      }

      return transaction.refreshToken.create({
        data: {
          userId: input.userId,
          familyId: input.familyId,
          parentTokenId: input.currentId,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
          userAgent: input.userAgent,
          ipAddress: input.ipAddress,
        },
        select: { id: true, familyId: true },
      });
    });
  }

  /**
   * Enforces the approved device limit: keeps the newest `maxFamilies` active families and
   * revokes the rest (`'SESSION_LIMIT'`). Returns the number of tokens revoked.
   */
  async enforceFamilyLimit(
    userId: string,
    maxFamilies: number,
    at: Date = new Date()
  ): Promise<number> {
    const families = await this.prisma.refreshToken.groupBy({
      by: ['familyId'],
      where: { userId, revokedAt: null, expiresAt: { gt: at } },
      _min: { createdAt: true },
      orderBy: { _min: { createdAt: 'desc' } },
    });

    const excess = families.slice(maxFamilies).map((family) => family.familyId);

    if (excess.length === 0) {
      return 0;
    }

    const result = await this.prisma.refreshToken.updateMany({
      where: { userId, familyId: { in: excess }, revokedAt: null },
      data: { revokedAt: at, revokedReason: 'SESSION_LIMIT' },
    });

    return result.count;
  }

  /** Revokes the session matching the hash; false when it was already revoked or unknown. */
  async revokeByHash(tokenHash: string, reason: string, at: Date = new Date()): Promise<boolean> {
    const result = await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: at, revokedReason: reason.slice(0, 50) },
    });

    return result.count > 0;
  }

  /**
   * Revokes every still-active token of a family (DEC-018 reuse detection). Already revoked
   * tokens keep their original reason, so the rotation history stays accurate.
   */
  async revokeFamily(familyId: string, reason: string, at: Date = new Date()): Promise<number> {
    const result = await this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: at, revokedReason: reason.slice(0, 50) },
    });

    return result.count;
  }

  /** Revokes every active session of a user and returns the number of sessions closed. */
  async revokeAllForUser(userId: string, reason: string, at: Date = new Date()): Promise<number> {
    const result = await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: at, revokedReason: reason.slice(0, 50) },
    });

    return result.count;
  }
}
