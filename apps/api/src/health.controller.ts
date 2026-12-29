import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle, Throttle } from './common/throttler/index.js';
import { Redis as IORedis } from 'ioredis';
import { Public } from './common/decorators/public.decorator.js';
import type { EnvConfig } from './config/env.config.js';
import { PrismaService } from './database/prisma.service.js';
import { AttachmentsService } from './modules/attachments/attachments.service.js';

type CheckState = 'ok' | 'error' | 'skipped';

interface ReadinessSnapshot {
  checks: {
    database: CheckState;
    redis: CheckState;
    s3: CheckState;
  };
  expiresAtMs: number;
}

const READINESS_CACHE_TTL_MS = 5_000;

@ApiTags('Health')
@Controller('health')
export class HealthController {
  private readinessCache: ReadinessSnapshot | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly attachmentsService: AttachmentsService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Get()
  @ApiOperation({ summary: 'API and PostgreSQL health check' })
  async check(): Promise<{
    status: 'ok';
    database: 'connected';
    uptimeSeconds: number;
    timestamp: string;
  }> {
    await this.prisma.$queryRaw`SELECT 1`;
    return {
      status: 'ok',
      database: 'connected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @SkipThrottle()
  @Get('live')
  @ApiOperation({ summary: 'Process liveness probe' })
  live(): {
    status: 'ok';
    uptimeSeconds: number;
    timestamp: string;
  } {
    return {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Get('ready')
  @ApiOperation({
    summary: 'Readiness probe checking PostgreSQL, Redis, and S3 connectivity',
  })
  async ready(): Promise<{
    status: 'ok';
    checks: {
      database: CheckState;
      redis: CheckState;
      s3: CheckState;
    };
    uptimeSeconds: number;
    timestamp: string;
  }> {
    const nowMs = Date.now();
    const timestamp = new Date(nowMs).toISOString();

    let checks: ReadinessSnapshot['checks'];
    if (this.readinessCache && this.readinessCache.expiresAtMs > nowMs) {
      checks = this.readinessCache.checks;
    } else {
      checks = await this.evaluateReadinessChecks();
      this.readinessCache = {
        checks,
        expiresAtMs: nowMs + READINESS_CACHE_TTL_MS,
      };
    }

    if (
      checks.database === 'error' ||
      checks.redis === 'error' ||
      checks.s3 === 'error'
    ) {
      throw new ServiceUnavailableException({
        status: 'degraded',
        checks,
        timestamp,
      });
    }

    return {
      status: 'ok' as const,
      checks,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp,
    };
  }

  private async evaluateReadinessChecks(): Promise<
    ReadinessSnapshot['checks']
  > {
    const nodeEnv = this.configService.get('NODE_ENV', { infer: true });
    const isServerless = Boolean(process.env.VERCEL);

    let database: CheckState = 'error';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      database = 'ok';
    } catch {
      database = 'error';
    }

    let redis: CheckState = 'skipped';
    const workerEnabled = this.configService.get(
      'ENABLE_NOTIFICATIONS_WORKER',
      { infer: true },
    );
    if (nodeEnv !== 'test' && workerEnabled && !isServerless) {
      redis = await this.checkRedis();
    }

    let s3: CheckState = 'skipped';
    if (nodeEnv !== 'test') {
      const s3Ok = await this.attachmentsService.checkHealth();
      s3 = s3Ok ? 'ok' : 'error';
    }

    return { database, redis, s3 };
  }

  private async checkRedis(): Promise<CheckState> {
    const redisUrl = this.configService.get('REDIS_URL', { infer: true });
    const host = this.configService.get('REDIS_HOST', { infer: true });
    const port = this.configService.get('REDIS_PORT', { infer: true });

    const client = redisUrl
      ? new IORedis(redisUrl, {
          maxRetriesPerRequest: 1,
          connectTimeout: 2000,
          lazyConnect: true,
        })
      : new IORedis({
          host,
          port,
          maxRetriesPerRequest: 1,
          connectTimeout: 2000,
          lazyConnect: true,
        });

    try {
      await client.connect();
      const pong = await client.ping();
      return pong === 'PONG' ? 'ok' : 'error';
    } catch {
      return 'error';
    } finally {
      await client.quit().catch(() => client.disconnect());
    }
  }
}
