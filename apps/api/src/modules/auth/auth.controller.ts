import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  AUTH_COOKIE_NAMES,
  type ForgotPasswordResponseDto,
  type RegisterResponseDto,
  type ResendVerificationResponseDto,
  type ResetPasswordResponseDto,
  type SupportedLocale,
  type UserProfileDto,
  type VerifyEmailResponseDto,
} from '@pms/shared';
import type { Request, Response } from 'express';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { EnvConfig } from '../../config/env.config';
import { UsersService } from '../users/users.service';
import { clearAuthCookies, setAuthCookies } from './auth-cookies.helper';
import { AuthService } from './auth.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('register')
  @ApiOperation({
    summary: 'Register a new landlord account and send email verification link',
  })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<RegisterResponseDto> {
    const result = await this.authService.register(dto);
    this.attachLocaleCookie(res, result.user.preferredLanguage);
    return result;
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify landlord email with single-use token and open session',
  })
  async verifyEmail(
    @Body() dto: VerifyEmailDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<VerifyEmailResponseDto> {
    const result = await this.authService.verifyEmail(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    this.attachCookies(res, result.tokens, result.user.preferredLanguage);
    return {
      user: result.user,
      verified: true,
    };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Resend email verification link (anti-enumeration & cooldown-safe)',
  })
  async resendVerification(
    @Body() dto: ResendVerificationDto,
  ): Promise<ResendVerificationResponseDto> {
    return this.authService.resendVerification(dto);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('forgot-password')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Request password reset link (anti-enumeration & cooldown-safe)',
  })
  async forgotPassword(
    @Body() dto: ForgotPasswordDto,
  ): Promise<ForgotPasswordResponseDto> {
    return this.authService.forgotPassword(dto);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Reset password with single-use token and revoke all active sessions',
  })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
    @Req() req: Request,
  ): Promise<ResetPasswordResponseDto> {
    return this.authService.resetPassword(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Authenticate verified landlord and set HttpOnly session cookies',
  })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: UserProfileDto }> {
    const result = await this.authService.login(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    this.attachCookies(res, result.tokens, result.user.preferredLanguage);
    return { user: result.user };
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue a fresh access token' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: UserProfileDto }> {
    const rawRefresh: unknown =
      req.cookies?.[AUTH_COOKIE_NAMES.REFRESH_TOKEN];
    const result = await this.authService.refresh(
      typeof rawRefresh === 'string' ? rawRefresh : undefined,
      {
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
      },
    );

    this.attachCookies(res, result.tokens, result.user.preferredLanguage);
    return { user: result.user };
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Revoke refresh session and clear authentication cookies',
  })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ success: true }> {
    const rawRefresh: unknown =
      req.cookies?.[AUTH_COOKIE_NAMES.REFRESH_TOKEN];
    await this.authService.logout(
      typeof rawRefresh === 'string' ? rawRefresh : undefined,
    );

    const isProd =
      this.configService.get('NODE_ENV', { infer: true }) === 'production';
    const cookieDomain = this.configService.get('COOKIE_DOMAIN', {
      infer: true,
    });
    clearAuthCookies(res, isProd, cookieDomain);
    return { success: true };
  }

  @Get('me')
  @ApiOperation({ summary: 'Get currently authenticated landlord session' })
  async me(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ user: UserProfileDto }> {
    const profile = await this.usersService.findByIdOrThrow(user.userId);
    return { user: profile };
  }

  private attachLocaleCookie(res: Response, locale: SupportedLocale): void {
    const isProd =
      this.configService.get('NODE_ENV', { infer: true }) === 'production';
    const cookieDomain = this.configService
      .get('COOKIE_DOMAIN', { infer: true })
      ?.trim();
    res.cookie(AUTH_COOKIE_NAMES.LOCALE, locale, {
      httpOnly: false,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      ...(cookieDomain ? { domain: cookieDomain } : {}),
      maxAge: 365 * 24 * 60 * 60 * 1000,
    });
  }

  private attachCookies(
    res: Response,
    tokens: { accessToken: string; refreshToken: string },
    locale: UserProfileDto['preferredLanguage'],
  ): void {
    setAuthCookies(res, tokens, {
      isProduction:
        this.configService.get('NODE_ENV', { infer: true }) === 'production',
      accessTtlSeconds: this.configService.get('JWT_ACCESS_TTL_SECONDS', {
        infer: true,
      }),
      refreshTtlSeconds: this.configService.get('JWT_REFRESH_TTL_SECONDS', {
        infer: true,
      }),
      locale,
      cookieDomain: this.configService.get('COOKIE_DOMAIN', { infer: true }),
    });
  }
}
