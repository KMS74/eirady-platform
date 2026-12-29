import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { Queue, Worker } from 'bullmq';
import { Redis as IORedis } from 'ioredis';
import type { EnvConfig } from '../../config/env.config.js';
import { PrismaService } from '../../database/prisma.service.js';
import { MailService } from './mail.service.js';
import type {
  BillingLifecycleEmailInput,
  LifecycleEmailKind,
} from './templates/billing-lifecycle.template.js';

const EMAIL_DISPATCH_QUEUE_NAME = 'pms-outbound-emails';
const SEND_LIFECYCLE_EMAIL_JOB = 'send-lifecycle-email';

export interface DispatchLifecycleEmailParams
  extends Omit<BillingLifecycleEmailInput, 'billingUrl' | 'invoiceUrl'> {
  ownerId: string;
  to: string;
  kind: LifecycleEmailKind;
  dedupeKey: string;
  invoiceId?: string;
}

@Injectable()
export class EmailDispatchService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EmailDispatchService.name);
  private queueConnection: IORedis | null = null;
  private workerConnection: IORedis | null = null;
  private queue: Queue | null = null;
  private worker: Worker | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  async onModuleInit(): Promise<void> {
    const nodeEnv = this.configService.get('NODE_ENV', { infer: true });
    const workerEnabled = this.configService.get(
      'ENABLE_NOTIFICATIONS_WORKER',
      { infer: true },
    );

    const isServerless = Boolean(process.env.VERCEL);
    if (nodeEnv === 'test' || !workerEnabled || isServerless) {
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
        this.logger.warn(`Email queue Redis warning: ${err.message}`);
      });
      this.workerConnection.on('error', (err) => {
        this.logger.warn(`Email worker Redis warning: ${err.message}`);
      });

      this.queue = new Queue(EMAIL_DISPATCH_QUEUE_NAME, {
        connection: this.queueConnection,
        defaultJobOptions: {
          removeOnComplete: 100,
          removeOnFail: 200,
          attempts: 4,
          backoff: { type: 'exponential', delay: 5000 },
        },
      });

      this.worker = new Worker<DispatchLifecycleEmailParams>(
        EMAIL_DISPATCH_QUEUE_NAME,
        async (job) => {
          if (job.name === SEND_LIFECYCLE_EMAIL_JOB) {
            await this.deliverNow(job.data);
          }
        },
        {
          connection: this.workerConnection,
          concurrency: 2,
          drainDelay: 30,
          stalledInterval: 300_000,
        },
      );

      this.worker.on('failed', (job, err) => {
        this.logger.error(
          `Outbound email job ${job?.id ?? 'unknown'} failed: ${err.message}`,
        );
      });
    } catch (err) {
      this.logger.warn(
        `Email BullMQ queue init skipped (falling back to direct send): ${
          err instanceof Error ? err.message : String(err)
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

  async dispatchLifecycleEmailOnce(
    params: DispatchLifecycleEmailParams,
  ): Promise<{ dispatched: boolean }> {
    try {
      await this.prisma.emailDispatch.create({
        data: {
          ownerId: params.ownerId,
          kind: params.kind,
          dedupeKey: params.dedupeKey,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return { dispatched: false };
      }
      throw error;
    }

    if (this.queue) {
      try {
        await this.queue.add(SEND_LIFECYCLE_EMAIL_JOB, params);
        return { dispatched: true };
      } catch (err) {
        this.logger.warn(
          `BullMQ enqueue failed for ${params.kind}; falling back to direct send: ${
            err instanceof Error ? err.message : String(err)
          }`,
        );
      }
    }

    try {
      await this.deliverNow(params);
    } catch (err) {
      await this.prisma.emailDispatch
        .deleteMany({
          where: {
            ownerId: params.ownerId,
            kind: params.kind,
            dedupeKey: params.dedupeKey,
          },
        })
        .catch(() => undefined);
      this.logger.error(
        `Direct lifecycle email send failed (${params.kind} -> ${params.to}): ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
      return { dispatched: false };
    }

    return { dispatched: true };
  }

  private async deliverNow(params: DispatchLifecycleEmailParams): Promise<void> {
    await this.mailService.sendBillingLifecycleEmail({
      to: params.to,
      kind: params.kind,
      fullName: params.fullName,
      locale: params.locale,
      plan: params.plan,
      invoiceId: params.invoiceId,
      invoiceNumber: params.invoiceNumber,
      amountEgp: params.amountEgp,
      periodEndDate: params.periodEndDate,
      graceDays: params.graceDays,
    });
  }
}
