import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureNestApp } from './app.setup';
import type { EnvConfig } from './config/env.config';
import { initApiSentry } from './observability/sentry';

async function bootstrap(): Promise<void> {
  initApiSentry();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableShutdownHooks();

  const configService = app.get<ConfigService<EnvConfig, true>>(ConfigService);
  const nodeEnv = configService.get('NODE_ENV', { infer: true });
  const port = configService.get('API_PORT', { infer: true });
  const trustProxyHops = configService.get('TRUST_PROXY_HOPS', { infer: true });

  if (trustProxyHops > 0) {
    app.set('trust proxy', trustProxyHops);
  }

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
