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
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@/common/throttler/index.js';
import {
  type AccountDeletionStatusDto,
  AUTH_COOKIE_NAMES,
} from '@eirady/shared';
import type {
  AppRequest,
  AppResponse,
} from '@/common/types/http.types.js';
import { AllowPendingDeletion } from '@/common/decorators/allow-pending-deletion.decorator.js';
import {
  type AuthenticatedUser,
  CurrentUser,
} from '@/common/decorators/current-user.decorator.js';
import { AccountService } from './account.service.js';
import { RequestAccountDeletionDto } from './dto/request-deletion.dto.js';

@ApiTags('Account')
@Controller('account')
export class AccountController {
  constructor(private readonly accountService: AccountService) {}

  @AllowPendingDeletion()
  @Throttle({ default: { limit: 3, ttl: 3600000 } })
  @Get('export')
  @ApiOperation({
    summary:
      'Stream a full ZIP archive of all owner records as UTF-8 BOM CSVs plus 24h signed attachment links (all plans including Free)',
  })
  async exportData(
    @CurrentUser() user: AuthenticatedUser,
    @Res() res: AppResponse,
  ): Promise<void> {
    await this.accountService.streamFullExportZip(user.userId, res);
  }

  @Post('deletion')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Schedule permanent account deletion after a 14-day grace window (requires password + typed confirmation)',
  })
  async requestDeletion(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RequestAccountDeletionDto,
    @Req() req: AppRequest,
  ): Promise<AccountDeletionStatusDto> {
    const rawRefresh: unknown =
      req.cookies?.[AUTH_COOKIE_NAMES.REFRESH_TOKEN];
    return this.accountService.scheduleDeletion(user.userId, dto, {
      currentRefreshToken:
        typeof rawRefresh === 'string' ? rawRefresh : undefined,
      ipAddress: req.ip,
    });
  }

  @AllowPendingDeletion()
  @Post('deletion/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancel a scheduled account deletion within the 14-day grace window',
  })
  async cancelDeletion(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: AppRequest,
  ): Promise<AccountDeletionStatusDto> {
    return this.accountService.cancelDeletion(user.userId, {
      ipAddress: req.ip,
    });
  }
}
