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
import { AUTH_COOKIE_NAMES, type UserProfileDto } from '@pms/shared';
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
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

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
  @ApiOperation({ summary: 'Register a new landlord account' })
  async register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ user: UserProfileDto }> {
    const result = await this.authService.register(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    this.attachCookies(res, result.tokens, result.user.preferredLanguage);
    return { user: result.user };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate landlord and set HttpOnly session cookies' })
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
  @ApiOperation({ summary: 'Revoke refresh session and clear authentication cookies' })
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
    clearAuthCookies(res, isProd);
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
    });
  }
}
