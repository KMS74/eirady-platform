import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AUTH_COOKIE_NAMES, type UserProfileDto } from '@pms/shared';
import type { Response } from 'express';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import type { EnvConfig } from '../../config/env.config';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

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
    res.cookie(AUTH_COOKIE_NAMES.LOCALE, updated.preferredLanguage, {
      httpOnly: false,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 365 * 24 * 60 * 60 * 1000,
    });

    return updated;
  }

  @Post('me/change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Change password and revoke existing refresh sessions' })
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    await this.usersService.changePassword(user.userId, dto);
  }
}
