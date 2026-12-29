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

      // Vercel always forwards traffic through at least 1 trusted edge proxy hop.
      // Default to 1 hop when TRUST_PROXY_HOPS=0 so req.ip resolves client IPs
      // for ThrottlerGuard, audit logs, and tenant digital signatures.
      const effectiveTrustProxyHops = trustProxyHops > 0 ? trustProxyHops : 1;
      app.set('trust proxy', effectiveTrustProxyHops);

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
