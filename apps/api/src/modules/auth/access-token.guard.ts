import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CONSTANTS } from '@polyglot/shared-config';
import type { Request } from 'express';

import { AppException, ERROR_CODES } from '../../common/http/error-codes';

export interface AuthenticatedRequest extends Request {
  auth?: { userId: string };
}

/**
 * Minimal bearer-token guard for endpoints that need the caller identity before the full
 * RBAC guards of P2-09/P2-10 exist. It verifies signature, expiry, issuer and audience.
 */
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = (request.header('authorization') ?? '').trim().split(/\s+/);

    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new AppException(ERROR_CODES.AUTHENTICATION_REQUIRED, 'Yêu cầu đăng nhập');
    }

    try {
      const payload = await this.jwt.verifyAsync<{ sub?: string }>(token, {
        issuer: CONSTANTS.JWT_ISSUER,
        audience: CONSTANTS.JWT_AUDIENCE,
      });

      if (typeof payload.sub !== 'string' || payload.sub.length === 0) {
        throw new AppException(ERROR_CODES.AUTHENTICATION_REQUIRED, 'Yêu cầu đăng nhập');
      }

      request.auth = { userId: payload.sub };

      return true;
    } catch (error) {
      if (error instanceof AppException) {
        throw error;
      }

      if ((error as { name?: string }).name === 'TokenExpiredError') {
        throw new AppException(ERROR_CODES.SESSION_EXPIRED, 'Phiên đăng nhập đã hết hạn');
      }

      throw new AppException(ERROR_CODES.AUTHENTICATION_REQUIRED, 'Yêu cầu đăng nhập');
    }
  }
}
