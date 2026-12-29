import type { IncomingMessage, ServerResponse } from 'node:http';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import {
  type NestNodeApplication,
  NodeAdapter,
  type NodeRouter,
} from '@nestjs/platform-node';
import { AppModule } from './app.module.js';
import { configureNestApp } from './app.setup.js';
import type { EnvConfig } from './config/env.config.js';
import { initApiSentry } from './observability/sentry.js';

let cachedRouterPromise: Promise<NodeRouter> | null = null;

export function resolveVercelTrustProxyHops(raw: string | undefined): number {
  const parsed = Number.parseInt(raw ?? '0', 10);
  // Vercel always forwards traffic through at least 1 trusted edge proxy hop.
  // Default to 1 hop when TRUST_PROXY_HOPS=0 so req.ip resolves client IPs
  // for ThrottlerGuard, audit logs, and tenant digital signatures.
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

async function getRouter(): Promise<NodeRouter> {
  if (!cachedRouterPromise) {
    cachedRouterPromise = (async () => {
      initApiSentry();
      const effectiveTrustProxyHops = resolveVercelTrustProxyHops(
        process.env.TRUST_PROXY_HOPS,
      );
      const adapter = new NodeAdapter({
        trustProxy: (_address: string, hop: number) =>
          hop < effectiveTrustProxyHops,
      });

      const app = await NestFactory.create<NestNodeApplication>(
        AppModule,
        adapter,
      );

      const configService =
        app.get<ConfigService<EnvConfig, true>>(ConfigService);
      const nodeEnv = configService.get('NODE_ENV', { infer: true });

      configureNestApp(app, { enableSwagger: nodeEnv !== 'production' });
      await app.init();

      return app.getHttpAdapter().getInstance();
    })().catch((err) => {
      cachedRouterPromise = null;
      throw err;
    });
  }

  return cachedRouterPromise;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const router = await getRouter();
  router(req, res);
}
