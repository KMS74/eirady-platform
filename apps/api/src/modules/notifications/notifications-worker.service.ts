import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DEFAULT_TIMEZONE } from '@eirady/shared';
import { Queue, Worker } from 'bullmq';
import { Redis as IORedis } from 'ioredis';
import type { EnvConfig } from '@/config/env.config.js';
import { AccountService } from '@/modules/account/account.service.js';
import { BillingService } from '@/modules/billing/billing.service.js';
import { NotificationsService } from './notifications.service.js';

const NOTIFICATIONS_QUEUE_NAME = 'eirady-daily-notifications';
const DAILY_SCAN_JOB_NAME = 'daily-rent-schedule-alerts';
const DAILY_SUBSCRIPTION_LIFECYCLE_JOB_NAME = 'daily-subscription-lifecycle';

@Injectable()
export class NotificationsWorkerService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(NotificationsWorkerService.name);
  private queueConnection: IORedis | null = null;
  private workerConnection: IORedis | null = null;
  private queue: Queue | null = null;
  private worker: Worker | null = null;

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly notificationsService: NotificationsService,
    private readonly billingService: BillingService,
    private readonly accountService: AccountService,
  ) {}

  async onModuleInit(): Promise<void> {
    const nodeEnv = this.configService.get('NODE_ENV', { infer: true });
    const workerEnabled = this.configService.get(
      'ENABLE_NOTIFICATIONS_WORKER',
      { infer: true },
    );

    const isServerless = Boolean(process.env.VERCEL);
    if (nodeEnv === 'test' || !workerEnabled || isServerless) {
      this.logger.log(
        `Notifications BullMQ worker skipped (NODE_ENV=${nodeEnv}, enabled=${String(workerEnabled)}, serverless=${String(isServerless)})`,
      );
      return;
    }

    const redisUrl = this.configService.get('REDIS_URL', { infer: true });
    const host = this.configService.get('REDIS_HOST', { infer: true });
    const port = this.configService.get('REDIS_PORT', { infer: true });

    try {
      const redisOpts = {
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
      };
      this.queueConnection = redisUrl
        ? new IORedis(redisUrl, redisOpts)
        : new IORedis({ host, port, ...redisOpts });
      this.workerConnection = redisUrl
        ? new IORedis(redisUrl, redisOpts)
        : new IORedis({ host, port, ...redisOpts });

      this.queueConnection.on('error', (err) => {
        this.logger.warn(`Redis queue connection warning: ${err.message}`);
      });
      this.workerConnection.on('error', (err) => {
        this.logger.warn(`Redis worker connection warning: ${err.message}`);
      });

      this.queue = new Queue(NOTIFICATIONS_QUEUE_NAME, {
        connection: this.queueConnection,
        defaultJobOptions: {
          removeOnComplete: 50,
          removeOnFail: 100,
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
        },
      });

      this.worker = new Worker(
        NOTIFICATIONS_QUEUE_NAME,
        async (job) => {
          if (job.name === DAILY_SUBSCRIPTION_LIFECYCLE_JOB_NAME) {
            const subResult = await this.billingService.runDailyLifecycle();
            const deletionResult =
              await this.accountService.processScheduledDeletions();
            this.logger.log(
              `Daily subscription lifecycle finished: processed=${subResult.processedCount}, expiredTrials=${subResult.expiredTrialsCount}, pastDue=${subResult.movedToPastDueCount}, expiredGrace=${subResult.expiredGraceCount}, notifications=${subResult.notificationsCreated}, hardDeletedAccounts=${deletionResult.deletedUsersCount}, anonymizedInvoices=${deletionResult.anonymizedInvoicesCount}`,
            );
            return { subResult, deletionResult };
          }

          const result =
            await this.notificationsService.scanAndGenerateForAllOwners();
          this.logger.log(
            `Daily Cairo alerts scan finished: owners=${result.ownersProcessed}, created=${result.notificationsCreated}`,
          );
          return result;
        },
        {
          connection: this.workerConnection,
          concurrency: 1,
          drainDelay: 30,
          stalledInterval: 300_000,
        },
      );

      this.worker.on('failed', (job, err) => {
        this.logger.error(
          `Notification job ${job?.id ?? 'unknown'} failed: ${err.message}`,
        );
      });

      // Schedule daily 06:30 Africa/Cairo subscription trial & renewal lifecycle
      await this.queue.upsertJobScheduler(
        DAILY_SUBSCRIPTION_LIFECYCLE_JOB_NAME,
        {
          pattern: '30 6 * * *',
          tz: DEFAULT_TIMEZONE,
        },
        {
          name: DAILY_SUBSCRIPTION_LIFECYCLE_JOB_NAME,
          data: {},
        },
      );

      // Schedule daily 07:00 Africa/Cairo repeatable alert scan
      await this.queue.upsertJobScheduler(
        DAILY_SCAN_JOB_NAME,
        {
          pattern: '0 7 * * *',
          tz: DEFAULT_TIMEZONE,
        },
        {
          name: DAILY_SCAN_JOB_NAME,
          data: {},
        },
      );

      this.logger.log(
        `BullMQ daily notifications scheduler active (07:00 ${DEFAULT_TIMEZONE}) on Redis ${host}:${port}`,
      );
    } catch (error) {
      this.logger.warn(
        `Could not initialize BullMQ notifications worker: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close().catch(() => undefined);
    await this.queue?.close().catch(() => undefined);
    await this.workerConnection?.quit().catch(() => undefined);
    await this.queueConnection?.quit().catch(() => undefined);
  }
}
