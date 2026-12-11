import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureNestApp } from './app.setup';
import type { EnvConfig } from './config/env.config';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configureNestApp(app, { enableSwagger: true });

  const configService = app.get<ConfigService<EnvConfig, true>>(ConfigService);
  const port = configService.get('API_PORT', { infer: true });

  await app.listen(port);
  Logger.log(
    `API listening on http://localhost:${port}/api/v1 (Swagger: http://localhost:${port}/api/docs)`,
    'Bootstrap',
  );
}

void bootstrap();
