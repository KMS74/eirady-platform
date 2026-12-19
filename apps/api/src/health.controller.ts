import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import IORedis from 'ioredis';
import { Public } from './common/decorators/public.decorator';
import type { EnvConfig } from './config/env.config';
import { PrismaService } from './database/prisma.service';
import { AttachmentsService } from './modules/attachments/attachments.service';

type CheckState = 'ok' | 'error' | 'skipped';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly attachmentsService: AttachmentsService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  @Public()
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
    const nodeEnv = this.configService.get('NODE_ENV', { infer: true });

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
    if (nodeEnv !== 'test' && workerEnabled) {
      redis = await this.checkRedis();
    }

    let s3: CheckState = 'skipped';
    if (nodeEnv !== 'test') {
      const s3Ok = await this.attachmentsService.checkHealth();
      s3 = s3Ok ? 'ok' : 'error';
    }

    const payload = {
      status: 'ok' as const,
      checks: { database, redis, s3 },
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };

    if (database === 'error' || redis === 'error' || s3 === 'error') {
      throw new ServiceUnavailableException({
        status: 'degraded',
        checks: { database, redis, s3 },
        timestamp: payload.timestamp,
      });
    }

    return payload;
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
