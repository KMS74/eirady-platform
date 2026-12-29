import type { IncomingMessage, ServerResponse } from 'node:http';
import { AUTH_COOKIE_NAMES } from '@eirady/shared';
import {
  INestApplication,
  ValidationPipe,
  VersioningType,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet, { type HelmetOptions } from 'helmet';
import { createRequestLoggerMiddleware } from './common/middleware/request-logger.middleware.js';
import type { EnvConfig } from './config/env.config.js';

type HelmetMiddleware = (
  req: IncomingMessage,
  res: ServerResponse,
  next: (err?: unknown) => void,
) => void;
type HelmetFactory = (options?: Readonly<HelmetOptions>) => HelmetMiddleware;

// Helmet v8 ships `"types": "./index.d.cts"` with `export { helmet as default }`
// and no `"types"` condition in `exports`. Under Vercel's `@vercel/node` TS pass,
// default-importing `helmet` from ESM can resolve to the CJS namespace object
// (`TS2349: This expression is not callable`). Unwrap safely for both ESM and CJS.
export const createHelmetMiddleware: HelmetFactory =
  typeof helmet === 'function'
    ? helmet
    : (helmet as unknown as { default: HelmetFactory }).default;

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
  app.use(createHelmetMiddleware());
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
