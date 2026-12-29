import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import {
  type NestNodeApplication,
  NodeAdapter,
} from '@nestjs/platform-node';
import { AppModule } from './app.module.js';
import { configureNestApp } from './app.setup.js';
import type { EnvConfig } from './config/env.config.js';
import { initApiSentry } from './observability/sentry.js';

function resolveTrustProxyHops(raw: string | undefined): number {
  const parsed = Number.parseInt(raw ?? '0', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

async function bootstrap(): Promise<void> {
  initApiSentry();
  const trustProxyHops = resolveTrustProxyHops(process.env.TRUST_PROXY_HOPS);
  const adapter = new NodeAdapter({
    trustProxy:
      trustProxyHops > 0
        ? (_address: string, hop: number) => hop < trustProxyHops
        : false,
  });

  const app = await NestFactory.create<NestNodeApplication>(AppModule, adapter);
  app.enableShutdownHooks();

  const configService = app.get<ConfigService<EnvConfig, true>>(ConfigService);
  const nodeEnv = configService.get('NODE_ENV', { infer: true });
  const port = configService.get('API_PORT', { infer: true });

  configureNestApp(app, { enableSwagger: nodeEnv !== 'production' });

  await app.listen(port);
  Logger.log(
    `API listening on http://localhost:${port}/api/v1 (${
      nodeEnv !== 'production'
        ? `Swagger: http://localhost:${port}/api/docs`
        : 'production mode'
    })`,
    'Bootstrap',
  );
}

void bootstrap();
