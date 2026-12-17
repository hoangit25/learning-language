import { Prisma } from '@prisma/client';

/**
 * Public projection of a user (DEC-015). `passwordHash` is deliberately absent, so a
 * repository read that returns this type can never leak the credential.
 */
export const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  displayName: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export type PublicUser = Prisma.UserGetPayload<{ select: typeof PUBLIC_USER_SELECT }>;

/** Credentials shape used only by the authentication flow (P2-04). */
export interface UserCredentials {
  id: string;
  email: string;
  passwordHash: string;
  isActive: boolean;
}

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  displayName: string;
  /** Roles connected atomically with the account (registration assigns STUDENT). */
  roleNames?: string[];
}

/**
 * Email is the natural account identifier: it is stored trimmed and lowercased so the
 * unique index behaves case-insensitively (DEC-015, DEC-019).
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
