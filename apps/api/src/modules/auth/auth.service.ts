import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';
import type { PublicUser } from '../users/user.types';
import { UsersRepository } from '../users/users.repository';

import { generateRefreshToken, hashToken, parseDurationMs } from './auth.tokens';
import type { ForgotPasswordDto } from './dto/forgot-password.dto';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { ResetPasswordDto } from './dto/reset-password.dto';
import { MailService } from './mail.service';
import { PasswordHasher } from './password/password-hasher';
import { validatePassword } from './password/password-policy';
import { PasswordResetTokensRepository } from './password-reset-tokens.repository';
import { RefreshTokensRepository } from './refresh-tokens.repository';

/** Self-registered accounts start as learners (DEC-016). */
const DEFAULT_ROLE = 'STUDENT';

/**
 * Argon2id hash of a random throwaway string. Verifying against it when no account exists
 * keeps the response time close to a wrong-password attempt, so timing cannot reveal
 * whether an email is registered (DEC-020).
 */
const DUMMY_PASSWORD_HASH =
  '$argon2id$v=19$m=19456,t=2,p=1$H2dMa1G6hWSzcKGvuDzrqA$8VTFJhAO56mv6LRzaoGsHce7O/Xv3ybWWLxY3YYdfzTA';

const INVALID_CREDENTIALS_MESSAGE = 'Email hoặc mật khẩu không đúng';
const SESSION_EXPIRED_MESSAGE = 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại';
const INVALID_RESET_TOKEN_MESSAGE = 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn';

/** DEC-021: single-use password-recovery token lifetime. */
const DEFAULT_PASSWORD_RESET_TTL = '15m';

/** DEC-018: at most five active refresh-token families (devices) per user. */
const MAX_ACTIVE_FAMILIES = 5;

export interface LoginContext {
  userAgent: string | null;
  ipAddress: string | null;
}

export interface LoginResult {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
  /** Access-token lifetime in seconds, for the client. */
  expiresIn: number;
}

export interface RefreshResult {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
  expiresIn: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly refreshTokens: RefreshTokensRepository,
    private readonly passwordResetTokens: PasswordResetTokensRepository,
    private readonly mail: MailService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService
  ) {}

  async register(input: RegisterDto): Promise<PublicUser> {
    const problems = validatePassword(input.password);

    if (problems.length > 0) {
      throw new AppException(
        ERROR_CODES.VALIDATION_ERROR,
        'Mật khẩu không đáp ứng yêu cầu',
        problems.map((message) => ({ field: 'password', message }))
      );
    }

    // Hash before touching the database so response time cannot reveal whether the email exists.
    const passwordHash = await this.passwordHasher.hash(input.password);

    try {
      return await this.users.create({
        email: input.email,
        passwordHash,
        displayName: input.displayName,
        roleNames: [DEFAULT_ROLE],
      });
    } catch (error) {
      if (error instanceof AppException && error.code === ERROR_CODES.RESOURCE_CONFLICT) {
        // Anti-enumeration (DEC-020): never confirm whether the email is already registered.
        throw new AppException(
          ERROR_CODES.RESOURCE_CONFLICT,
          'Không thể tạo tài khoản với thông tin đã cung cấp'
        );
      }

      throw error;
    }
  }

  /**
   * Verifies credentials and starts a session (DEC-018):
   * a 15-minute access JWT plus an opaque 7-day refresh token stored only as a SHA-256 hash.
   * Every failure path returns the same INVALID_CREDENTIALS error, so the response never
   * reveals whether the email exists, the password is wrong or the account is inactive.
   */
  async login(input: LoginDto, context: LoginContext): Promise<LoginResult> {
    const credentials = await this.users.findCredentialsByEmail(input.email);
    const passwordMatches = await this.passwordHasher.verify(
      credentials?.passwordHash ?? DUMMY_PASSWORD_HASH,
      input.password
    );

    if (!credentials || !passwordMatches || !credentials.isActive) {
      throw new AppException(ERROR_CODES.INVALID_CREDENTIALS, INVALID_CREDENTIALS_MESSAGE);
    }

    const user = await this.users.findPublicById(credentials.id);

    if (!user) {
      throw new AppException(ERROR_CODES.INVALID_CREDENTIALS, INVALID_CREDENTIALS_MESSAGE);
    }

    const now = new Date();
    const loggedIn = await this.users.markLogin(credentials.id, now);

    if (!loggedIn) {
      throw new AppException(ERROR_CODES.INVALID_CREDENTIALS, INVALID_CREDENTIALS_MESSAGE);
    }

    const accessTtl = this.config.get<string>('JWT_ACCESS_TOKEN_TTL') ?? '15m';
    const refreshTtl = this.config.get<string>('JWT_REFRESH_TOKEN_TTL') ?? '7d';
    const accessToken = await this.jwt.signAsync({ sub: credentials.id }, { expiresIn: accessTtl });

    const refreshToken = generateRefreshToken();
    const refreshTokenExpiresAt = new Date(now.getTime() + parseDurationMs(refreshTtl));

    await this.refreshTokens.create({
      userId: credentials.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: refreshTokenExpiresAt,
      userAgent: context.userAgent ? context.userAgent.slice(0, 512) : null,
      ipAddress: context.ipAddress ? context.ipAddress.slice(0, 45) : null,
    });

    // DEC-018: a sixth concurrent device closes the oldest family.
    await this.refreshTokens.enforceFamilyLimit(credentials.id, MAX_ACTIVE_FAMILIES);

    return {
      user: { ...user, lastLoginAt: now },
      accessToken,
      refreshToken,
      refreshTokenExpiresAt,
      expiresIn: Math.floor(parseDurationMs(accessTtl) / 1000),
    };
  }

  /**
   * Revokes the presented session (DEC-018). Idempotent: an absent, unknown or already
   * revoked token returns false instead of failing, so logout never traps a client.
   */
  async logout(refreshToken: string | null): Promise<boolean> {
    if (!refreshToken) {
      return false;
    }

    return this.refreshTokens.revokeByHash(hashToken(refreshToken), 'LOGOUT');
  }

  /** Revokes every active session of the user and returns how many were closed. */
  async logoutAll(userId: string): Promise<number> {
    return this.refreshTokens.revokeAllForUser(userId, 'LOGOUT_ALL');
  }

  /**
   * Rotates a refresh session (DEC-018): the presented token is consumed (`'ROTATED'`) and a
   * successor is created in the same family, linked through `parent_token_id`. Rotation is
   * atomic, so two concurrent requests cannot both succeed.
   */
  async refresh(refreshToken: string | null, context: LoginContext): Promise<RefreshResult> {
    if (!refreshToken) {
      throw new AppException(ERROR_CODES.SESSION_EXPIRED, SESSION_EXPIRED_MESSAGE);
    }

    const record = await this.refreshTokens.findByHash(hashToken(refreshToken));
    const now = new Date();

    if (!record) {
      throw new AppException(ERROR_CODES.SESSION_EXPIRED, SESSION_EXPIRED_MESSAGE);
    }

    if (record.revokedAt !== null) {
      // Reuse detection (DEC-018): a consumed token presented again means the token leaked.
      // Every still-active member of the family is revoked; the replay is refused either way.
      await this.refreshTokens.revokeFamily(record.familyId, 'REUSE_DETECTED');

      throw new AppException(ERROR_CODES.SESSION_EXPIRED, SESSION_EXPIRED_MESSAGE);
    }

    if (
      record.expiresAt.getTime() <= now.getTime() ||
      !record.user.isActive ||
      record.user.deletedAt !== null
    ) {
      throw new AppException(ERROR_CODES.SESSION_EXPIRED, SESSION_EXPIRED_MESSAGE);
    }

    const accessTtl = this.config.get<string>('JWT_ACCESS_TOKEN_TTL') ?? '15m';
    const refreshTtl = this.config.get<string>('JWT_REFRESH_TOKEN_TTL') ?? '7d';
    const accessToken = await this.jwt.signAsync({ sub: record.userId }, { expiresIn: accessTtl });

    const nextRefreshToken = generateRefreshToken();
    const refreshTokenExpiresAt = new Date(now.getTime() + parseDurationMs(refreshTtl));

    const rotated = await this.refreshTokens.rotate({
      currentId: record.id,
      userId: record.userId,
      familyId: record.familyId,
      tokenHash: hashToken(nextRefreshToken),
      expiresAt: refreshTokenExpiresAt,
      userAgent: context.userAgent ? context.userAgent.slice(0, 512) : null,
      ipAddress: context.ipAddress ? context.ipAddress.slice(0, 45) : null,
    });

    if (!rotated) {
      // A concurrent request consumed the token first (or it was revoked in between).
      throw new AppException(ERROR_CODES.SESSION_EXPIRED, SESSION_EXPIRED_MESSAGE);
    }

    return {
      accessToken,
      refreshToken: nextRefreshToken,
      refreshTokenExpiresAt,
      expiresIn: Math.floor(parseDurationMs(accessTtl) / 1000),
    };
  }

  /**
   * Starts password recovery (DEC-018, DEC-021). The response is identical for unknown,
   * inactive and existing accounts; a token is created only for an active account whose
   * email matched. Only the SHA-256 hash is stored; the plaintext goes to the email alone.
   */
  async forgotPassword(input: ForgotPasswordDto): Promise<void> {
    const credentials = await this.users.findCredentialsByEmail(input.email);

    if (!credentials || !credentials.isActive) {
      return;
    }

    const now = new Date();
    const ttl = this.config.get<string>('PASSWORD_RESET_TOKEN_TTL') ?? DEFAULT_PASSWORD_RESET_TTL;
    const ttlMs = parseDurationMs(ttl);
    const token = generateRefreshToken();

    await this.passwordResetTokens.invalidateActiveForUser(credentials.id, now);
    await this.passwordResetTokens.create({
      userId: credentials.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + ttlMs),
    });

    const appUrl = (this.config.get<string>('APP_URL') ?? 'http://localhost:3000').replace(
      /\/+$/,
      ''
    );
    const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(token)}`;

    try {
      await this.mail.sendPasswordReset({
        to: credentials.email,
        resetUrl,
        expiresInMinutes: Math.max(1, Math.round(ttlMs / 60_000)),
      });
    } catch {
      // Never surface mail-provider failures, and never log the token.
      this.logger.warn('The password-recovery email could not be sent.');
    }
  }

  /**
   * Completes password recovery: validates the approved policy, consumes the single-use
   * token, stores the Argon2id hash and revokes every refresh session in one transaction.
   * An invalid, expired or already used token returns a generic validation error.
   */
  async resetPassword(input: ResetPasswordDto): Promise<void> {
    const problems = validatePassword(input.password);

    if (problems.length > 0) {
      throw new AppException(
        ERROR_CODES.VALIDATION_ERROR,
        'Mật khẩu không đáp ứng yêu cầu',
        problems.map((message) => ({ field: 'password', message }))
      );
    }

    const invalidLink = (): AppException =>
      new AppException(ERROR_CODES.VALIDATION_ERROR, INVALID_RESET_TOKEN_MESSAGE, [
        { field: 'token', message: INVALID_RESET_TOKEN_MESSAGE },
      ]);

    const record = await this.passwordResetTokens.findValidByHash(hashToken(input.token));

    if (!record || !record.user.isActive || record.user.deletedAt !== null) {
      throw invalidLink();
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const reset = await this.passwordResetTokens.resetPassword({
      tokenId: record.id,
      userId: record.userId,
      passwordHash,
      at: new Date(),
    });

    if (!reset) {
      throw invalidLink();
    }
  }
}
