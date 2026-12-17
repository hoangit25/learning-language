import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

export interface CreatePasswordResetTokenInput {
  userId: string;
  /** SHA-256 hex digest; the plaintext token is never stored. */
  tokenHash: string;
  expiresAt: Date;
}

export interface ResetPasswordInput {
  tokenId: string;
  userId: string;
  passwordHash: string;
  at: Date;
}

export interface ValidPasswordResetToken {
  id: string;
  userId: string;
  user: { isActive: boolean; deletedAt: Date | null };
}

/**
 * Persistence for single-use password recovery tokens (DEC-018, DEC-021).
 *
 * Only the SHA-256 hash is stored. The final reset runs in one transaction, so a token can
 * never be consumed twice and a password change always revokes every refresh session.
 */
@Injectable()
export class PasswordResetTokensRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Marks any outstanding token of the user as used, so only the newest link works. */
  async invalidateActiveForUser(userId: string, at: Date = new Date()): Promise<number> {
    const result = await this.prisma.passwordResetToken.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: at },
    });

    return result.count;
  }

  async create(input: CreatePasswordResetTokenInput): Promise<{ id: string }> {
    return this.prisma.passwordResetToken.create({
      data: {
        userId: input.userId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      },
      select: { id: true },
    });
  }

  async findValidByHash(
    tokenHash: string,
    at: Date = new Date()
  ): Promise<ValidPasswordResetToken | null> {
    return this.prisma.passwordResetToken.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: at } },
      select: {
        id: true,
        userId: true,
        user: { select: { isActive: true, deletedAt: true } },
      },
    });
  }

  /**
   * Consumes the token, stores the new password hash and revokes every active refresh
   * session (`'PASSWORD_CHANGED'`) atomically. Returns false when the token was already
   * consumed or expired between the read and the transaction.
   */
  async resetPassword(input: ResetPasswordInput): Promise<boolean> {
    return this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.passwordResetToken.updateMany({
        where: { id: input.tokenId, usedAt: null, expiresAt: { gt: input.at } },
        data: { usedAt: input.at },
      });

      if (consumed.count === 0) {
        return false;
      }

      await transaction.user.update({
        where: { id: input.userId },
        data: { passwordHash: input.passwordHash },
      });

      // Any other outstanding recovery link for this user becomes unusable at the same time.
      await transaction.passwordResetToken.updateMany({
        where: { userId: input.userId, usedAt: null },
        data: { usedAt: input.at },
      });

      await transaction.refreshToken.updateMany({
        where: { userId: input.userId, revokedAt: null },
        data: { revokedAt: input.at, revokedReason: 'PASSWORD_CHANGED' },
      });

      return true;
    });
  }
}
