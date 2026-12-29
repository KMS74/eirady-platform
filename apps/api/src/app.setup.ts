import { AUTH_COOKIE_NAMES } from '@eirady/shared';
import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { createRequestLoggerMiddleware } from './common/middleware/request-logger.middleware.js';
import type { EnvConfig } from './config/env.config.js';

export function configureNestApp(
  app: INestApplication,
  options: { enableSwagger?: boolean } = { enableSwagger: true },
): void {
  const configService = app.get<ConfigService<EnvConfig, true>>(ConfigService);
  const corsOrigin = configService.get('CORS_ORIGIN', { infer: true });
  const nodeEnv = configService.get('NODE_ENV', { infer: true });

  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });
  app.use(helmet());
  app.use(cookieParser());
  app.use(createRequestLoggerMiddleware({ silent: nodeEnv === 'test' }));

  app.enableCors({
    origin: corsOrigin.split(',').map((o) => o.trim()),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  if (options.enableSwagger) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Eirady API')
      .setDescription(
        'Eirady — Financial-first rental & property management REST API for landlords in Egypt',
      )
      .setVersion('0.1.0')
      .addBearerAuth()
      .addCookieAuth(AUTH_COOKIE_NAMES.ACCESS_TOKEN)
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }
}
