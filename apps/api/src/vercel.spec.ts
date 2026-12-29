import http from 'node:http';
import { Controller, Get, Module, Req, Res } from '@nestjs/common';
import {
  type NestNodeApplication,
  NodeAdapter,
} from '@nestjs/platform-node';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { createHelmetMiddleware } from './app.setup.js';
import { createRequestLoggerMiddleware } from './common/middleware/request-logger.middleware.js';
import type { AppRequest, AppResponse } from './common/types/http.types.js';
import { resolveVercelTrustProxyHops } from './vercel.js';

@Controller('probe')
class ProbeController {
  @Get()
  probe(
    @Req() req: AppRequest,
    @Res({ passthrough: true }) res: AppResponse,
  ): { ip: string | undefined; incomingCookie: string | undefined } {
    res.cookie('probe_cookie', 'ok', { httpOnly: true, sameSite: 'lax' });
    return {
      ip: req.ip,
      incomingCookie: req.cookies?.['client_cookie'],
    };
  }
}

@Module({
  controllers: [ProbeController],
})
class ProbeModule {}

describe('Vercel NodeAdapter handler compatibility', () => {
  it('defaults Vercel trustProxy hops to 1 when unset or 0 and preserves positive values', () => {
    expect(resolveVercelTrustProxyHops(undefined)).toBe(1);
    expect(resolveVercelTrustProxyHops('0')).toBe(1);
    expect(resolveVercelTrustProxyHops('-2')).toBe(1);
    expect(resolveVercelTrustProxyHops('invalid')).toBe(1);
    expect(resolveVercelTrustProxyHops('2')).toBe(2);
  });

  it('serves raw Node IncomingMessage/ServerResponse via NodeRouter with trustProxy, helmet, cookies, and X-Request-Id', async () => {
    const trustProxyHops = resolveVercelTrustProxyHops('0');
    const adapter = new NodeAdapter({
      trustProxy: (_address: string, hop: number) => hop < trustProxyHops,
    });

    const moduleRef = await Test.createTestingModule({
      imports: [ProbeModule],
    }).compile();

    const app = moduleRef.createNestApplication<NestNodeApplication>(adapter);
    app.use(createHelmetMiddleware());
    app.use(cookieParser());
    app.use(createRequestLoggerMiddleware({ silent: true }));
    await app.init();

    const router = app.getHttpAdapter().getInstance();
    const server = http.createServer((req, res) => router(req, res));

    try {
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const address = server.address();
      if (!address || typeof address === 'string') {
        throw new Error('Failed to bind ephemeral port');
      }

      const response = await fetch(`http://127.0.0.1:${address.port}/probe`, {
        headers: {
          'x-forwarded-for': '198.51.100.10, 203.0.113.42',
          cookie: 'client_cookie=hello',
        },
      });

      expect(response.status).toBe(200);
      expect(response.headers.get('x-request-id')).toBeTruthy();
      expect(response.headers.get('x-content-type-options')).toBe('nosniff');
      expect(response.headers.get('set-cookie')).toContain('probe_cookie=ok');

      const body = (await response.json()) as {
        ip: string | undefined;
        incomingCookie: string | undefined;
      };
      // With 1 trusted proxy hop, the rightmost forwarded IP (203.0.113.42) is selected,
      // preventing client-side X-Forwarded-For spoofing (198.51.100.10).
      expect(body.ip).toBe('203.0.113.42');
      expect(body.incomingCookie).toBe('hello');
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await app.close();
    }
  });
});
