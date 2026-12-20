import type { IncomingMessage, ServerResponse } from 'node:http';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureNestApp } from './app.setup';
import type { EnvConfig } from './config/env.config';
import { initApiSentry } from './observability/sentry';

type ExpressHandler = (req: IncomingMessage, res: ServerResponse) => void;

let cachedHandlerPromise: Promise<ExpressHandler> | null = null;

async function getHandler(): Promise<ExpressHandler> {
  if (!cachedHandlerPromise) {
    cachedHandlerPromise = (async () => {
      initApiSentry();
      const app = await NestFactory.create<NestExpressApplication>(AppModule);

      const configService =
        app.get<ConfigService<EnvConfig, true>>(ConfigService);
      const nodeEnv = configService.get('NODE_ENV', { infer: true });
      const trustProxyHops = configService.get('TRUST_PROXY_HOPS', {
        infer: true,
      });

      if (trustProxyHops > 0) {
        app.set('trust proxy', trustProxyHops);
      }

      configureNestApp(app, { enableSwagger: nodeEnv !== 'production' });
      await app.init();

      return app.getHttpAdapter().getInstance() as ExpressHandler;
    })().catch((err) => {
      cachedHandlerPromise = null;
      throw err;
    });
  }

  return cachedHandlerPromise;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const expressHandler = await getHandler();
  expressHandler(req, res);
}
