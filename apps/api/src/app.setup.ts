import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { requestLoggerMiddleware } from './common/middleware/request-logger.middleware';
import type { EnvConfig } from './config/env.config';

export function configureNestApp(
  app: INestApplication,
  options: { enableSwagger?: boolean } = { enableSwagger: true },
): void {
  const configService = app.get<ConfigService<EnvConfig, true>>(ConfigService);
  const corsOrigin = configService.get('CORS_ORIGIN', { infer: true });

  app.setGlobalPrefix('api/v1');
  app.use(helmet());
  app.use(cookieParser());
  app.use(requestLoggerMiddleware);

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

  app.useGlobalFilters(new AllExceptionsFilter());

  if (options.enableSwagger) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Property Management SaaS API')
      .setDescription(
        'Financial-first Property Management REST API for landlords in Egypt',
      )
      .setVersion('0.1.0')
      .addBearerAuth()
      .addCookieAuth('pms_access_token')
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }
}
