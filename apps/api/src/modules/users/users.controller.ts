import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AUTH_COOKIE_NAMES,
  type OnboardingStatusDto,
  type UserProfileDto,
} from '@pms/shared';
import type {
  AppRequest as Request,
  AppResponse as Response,
} from '../../common/types/http.types.js';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import type { EnvConfig } from '../../config/env.config.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Get authenticated landlord profile and settings' })
  async getMe(@CurrentUser() user: AuthenticatedUser): Promise<UserProfileDto> {
    return this.usersService.findByIdOrThrow(user.userId);
  }

  @Get('me/onboarding')
  @ApiOperation({
    summary: 'Get computed onboarding checklist progress for the current landlord',
  })
  async getOnboarding(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<OnboardingStatusDto> {
    return this.usersService.getOnboardingStatus(user.userId);
  }

  @Post('me/onboarding/dismiss')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Dismiss the dashboard onboarding checklist card' })
  async dismissOnboarding(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<OnboardingStatusDto> {
    return this.usersService.dismissOnboarding(user.userId);
  }

  @Patch('me')
  @ApiOperation({
    summary: 'Update landlord profile, language, and timezone settings',
  })
  async updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserProfileDto> {
    const updated = await this.usersService.updateProfile(user.userId, dto);

    const isProd =
      this.configService.get('NODE_ENV', { infer: true }) === 'production';
    const cookieDomain = this.configService
      .get('COOKIE_DOMAIN', { infer: true })
      ?.trim();
    res.cookie(AUTH_COOKIE_NAMES.LOCALE, updated.preferredLanguage, {
      httpOnly: false,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      ...(cookieDomain ? { domain: cookieDomain } : {}),
      maxAge: 365 * 24 * 60 * 60 * 1000,
    });

    return updated;
  }

  @Patch('me/password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Change password and revoke all other active refresh sessions',
  })
  async updatePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
  ): Promise<void> {
    const rawRefresh: unknown =
      req.cookies?.[AUTH_COOKIE_NAMES.REFRESH_TOKEN];
    await this.usersService.changePassword(user.userId, dto, {
      currentRefreshToken:
        typeof rawRefresh === 'string' ? rawRefresh : undefined,
      ipAddress: req.ip,
    });
  }

  @Post('me/change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      'Change password (legacy alias) and revoke other active refresh sessions',
  })
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
    @Req() req: Request,
  ): Promise<void> {
    const rawRefresh: unknown =
      req.cookies?.[AUTH_COOKIE_NAMES.REFRESH_TOKEN];
    await this.usersService.changePassword(user.userId, dto, {
      currentRefreshToken:
        typeof rawRefresh === 'string' ? rawRefresh : undefined,
      ipAddress: req.ip,
    });
  }
}
