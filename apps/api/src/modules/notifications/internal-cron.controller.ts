import { timingSafeEqual } from 'node:crypto';
import {
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@/common/throttler/index.js';
import { Public } from '@/common/decorators/public.decorator.js';
import type { EnvConfig } from '@/config/env.config.js';
import { AccountService } from '@/modules/account/account.service.js';
import { BillingService } from '@/modules/billing/billing.service.js';
import { NotificationsService } from './notifications.service.js';

@ApiExcludeController()
@Public()
@SkipThrottle()
@Controller('internal/cron')
export class InternalCronController {
  private readonly logger = new Logger(InternalCronController.name);

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly billingService: BillingService,
    private readonly accountService: AccountService,
    private readonly notificationsService: NotificationsService,
  ) {}

  @Get('daily')
  @HttpCode(HttpStatus.OK)
  async runDailyGet(
    @Headers('authorization') authorization?: string,
  ): Promise<Record<string, unknown>> {
    return this.executeDaily(authorization);
  }

  @Post('daily')
  @HttpCode(HttpStatus.OK)
  async runDailyPost(
    @Headers('authorization') authorization?: string,
  ): Promise<Record<string, unknown>> {
    return this.executeDaily(authorization);
  }

  private async executeDaily(
    authorization?: string,
  ): Promise<Record<string, unknown>> {
    this.assertAuthorized(authorization);

    const startedAt = Date.now();
    const billing = await this.billingService.runDailyLifecycle();
    const deletions = await this.accountService.processScheduledDeletions();
    const alerts = await this.notificationsService.scanAndGenerateForAllOwners();
    const durationMs = Date.now() - startedAt;

    this.logger.log(
      `Internal daily cron completed in ${durationMs}ms: billingProcessed=${billing.processedCount}, expiredTrials=${billing.expiredTrialsCount}, pastDue=${billing.movedToPastDueCount}, expiredGrace=${billing.expiredGraceCount}, deletedUsers=${deletions.deletedUsersCount}, ownersScanned=${alerts.ownersProcessed}, alertsCreated=${alerts.notificationsCreated}`,
    );

    return {
      status: 'ok',
      durationMs,
      billing,
      deletions,
      alerts,
      timestamp: new Date().toISOString(),
    };
  }

  private assertAuthorized(authorization?: string): void {
    const expectedSecret = this.configService
      .get('CRON_SECRET', { infer: true })
      ?.trim();

    if (!expectedSecret) {
      throw new ServiceUnavailableException(
        'CRON_SECRET is not configured on this instance',
      );
    }

    if (!authorization || !authorization.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing cron bearer token');
    }

    const provided = Buffer.from(authorization.slice('Bearer '.length).trim());
    const expected = Buffer.from(expectedSecret);

    if (
      provided.length !== expected.length ||
      !timingSafeEqual(provided, expected)
    ) {
      throw new UnauthorizedException('Invalid cron bearer token');
    }
  }
}
