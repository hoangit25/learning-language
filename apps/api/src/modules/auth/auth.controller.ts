import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CONSTANTS } from '@polyglot/shared-config';
import type { Request, Response } from 'express';

import type { PublicUser } from '../users/user.types';

import { AccessTokenGuard } from './access-token.guard';
import { AuthService } from './auth.service';
import { readCookie } from './cookies';
import { CurrentUserId } from './current-user-id.decorator';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a learner account' })
  async register(@Body() dto: RegisterDto): Promise<{ user: PublicUser }> {
    const user = await this.authService.register(dto);

    return { user };
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Start password recovery (same response for every email)' })
  async forgotPassword(@Body() dto: ForgotPasswordDto): Promise<{ requested: true }> {
    await this.authService.forgotPassword(dto);

    return { requested: true };
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Complete password recovery with a single-use token' })
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<{ reset: true }> {
    await this.authService.resetPassword(dto);

    return { reset: true };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate and start a refresh-token session' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response
  ): Promise<{ user: PublicUser; accessToken: string; expiresIn: number }> {
    const result = await this.authService.login(dto, {
      userAgent: request.header('user-agent') ?? null,
      ipAddress: request.ip ?? null,
    });

    // DEC-018: the refresh token travels only in an httpOnly cookie, never in the body.
    this.setRefreshCookie(response, result.refreshToken, result.refreshTokenExpiresAt);

    return {
      user: result.user,
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
    };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate the refresh token and issue a new access token' })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response
  ): Promise<{ accessToken: string; expiresIn: number }> {
    const token = readCookie(request.header('cookie'), CONSTANTS.REFRESH_TOKEN_COOKIE_NAME);

    try {
      const result = await this.authService.refresh(token, {
        userAgent: request.header('user-agent') ?? null,
        ipAddress: request.ip ?? null,
      });

      this.setRefreshCookie(response, result.refreshToken, result.refreshTokenExpiresAt);

      return { accessToken: result.accessToken, expiresIn: result.expiresIn };
    } catch (error) {
      // A failed refresh must not leave a stale cookie behind.
      this.clearRefreshCookie(response);
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke the presented refresh token and clear the cookie' })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response
  ): Promise<{ revoked: boolean }> {
    const token = readCookie(request.header('cookie'), CONSTANTS.REFRESH_TOKEN_COOKIE_NAME);
    const revoked = await this.authService.logout(token);

    this.clearRefreshCookie(response);

    return { revoked };
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke every active session of the authenticated user' })
  async logoutAll(
    @CurrentUserId() userId: string,
    @Res({ passthrough: true }) response: Response
  ): Promise<{ revoked: number }> {
    const revoked = await this.authService.logoutAll(userId);

    this.clearRefreshCookie(response);

    return { revoked };
  }

  private setRefreshCookie(response: Response, token: string, expires: Date): void {
    response.cookie(CONSTANTS.REFRESH_TOKEN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: CONSTANTS.REFRESH_TOKEN_COOKIE_PATH,
      expires,
    });
  }

  private clearRefreshCookie(response: Response): void {
    response.clearCookie(CONSTANTS.REFRESH_TOKEN_COOKIE_NAME, {
      httpOnly: true,
      secure: this.config.get<string>('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: CONSTANTS.REFRESH_TOKEN_COOKIE_PATH,
    });
  }
}
