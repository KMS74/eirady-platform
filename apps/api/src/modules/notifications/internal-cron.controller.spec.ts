import { vi } from 'vitest';
import {
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { EnvConfig } from '@/config/env.config.js';
import type { AccountService } from '@/modules/account/account.service.js';
import type { BillingService } from '@/modules/billing/billing.service.js';
import { InternalCronController } from './internal-cron.controller.js';
import type { NotificationsService } from './notifications.service.js';

function createController(cronSecret?: string) {
  const configService = {
    get: vi.fn((key: string) =>
      key === 'CRON_SECRET' ? cronSecret : undefined,
    ),
  } as unknown as ConfigService<EnvConfig, true>;

  const billingService = {
    runDailyLifecycle: vi.fn().mockResolvedValue({
      processedCount: 3,
      expiredTrialsCount: 1,
      movedToPastDueCount: 0,
      expiredGraceCount: 0,
      notificationsCreated: 1,
    }),
  } as unknown as BillingService;

  const accountService = {
    processScheduledDeletions: vi.fn().mockResolvedValue({
      deletedUsersCount: 0,
      anonymizedInvoicesCount: 0,
    }),
  } as unknown as AccountService;

  const notificationsService = {
    scanAndGenerateForAllOwners: vi.fn().mockResolvedValue({
      ownersProcessed: 5,
      notificationsCreated: 2,
    }),
  } as unknown as NotificationsService;

  const controller = new InternalCronController(
    configService,
    billingService,
    accountService,
    notificationsService,
  );

  return {
    controller,
    billingService,
    accountService,
    notificationsService,
  };
}

describe('InternalCronController', () => {
  it('returns 503 when CRON_SECRET is not configured', async () => {
    const { controller } = createController(undefined);

    await expect(
      controller.runDailyGet('Bearer anything-at-all'),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('rejects missing or invalid bearer tokens with 401', async () => {
    const { controller, billingService } = createController(
      'super-secret-cron-token-1234',
    );

    await expect(controller.runDailyGet(undefined)).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(
      controller.runDailyPost('Bearer wrong-token-12345678'),
    ).rejects.toThrow(UnauthorizedException);
    expect(billingService.runDailyLifecycle).not.toHaveBeenCalled();
  });

  it('runs billing lifecycle, scheduled deletions, and rent alerts when authorized', async () => {
    const secret = 'super-secret-cron-token-1234';
    const {
      controller,
      billingService,
      accountService,
      notificationsService,
    } = createController(secret);

    const result = await controller.runDailyGet(`Bearer ${secret}`);

    expect(result.status).toBe('ok');
    expect(billingService.runDailyLifecycle).toHaveBeenCalledTimes(1);
    expect(accountService.processScheduledDeletions).toHaveBeenCalledTimes(1);
    expect(
      notificationsService.scanAndGenerateForAllOwners,
    ).toHaveBeenCalledTimes(1);
  });
});
