import { type ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SkipThrottle, Throttle, ThrottlerGuard } from './index.js';

class DemoController {
  defaultRoute(): void {}

  @Throttle({ default: { limit: 2, ttl: 1000 } })
  strictRoute(): void {}

  @SkipThrottle()
  skippedRoute(): void {}
}

function createContext(
  handlerName: keyof DemoController,
  ip = '203.0.113.10',
): { context: ExecutionContext; headers: Record<string, string> } {
  const headers: Record<string, string> = {};
  const handler = DemoController.prototype[handlerName];
  const req = { ip, socket: { remoteAddress: ip } };
  const res = {
    setHeader(name: string, value: string): void {
      headers[name] = value;
    },
  };

  const context = {
    getType: () => 'http',
    getClass: () => DemoController,
    getHandler: () => handler,
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => res,
    }),
  } as unknown as ExecutionContext;

  return { context, headers };
}

describe('ThrottlerGuard (native ESM)', () => {
  it('enforces route @Throttle override and emits rate-limit headers', () => {
    const guard = new ThrottlerGuard(new Reflector(), [
      { ttl: 60_000, limit: 120 },
    ]);

    const first = createContext('strictRoute');
    expect(guard.canActivate(first.context)).toBe(true);
    expect(first.headers['X-RateLimit-Limit']).toBe('2');
    expect(first.headers['X-RateLimit-Remaining']).toBe('1');

    const second = createContext('strictRoute');
    expect(guard.canActivate(second.context)).toBe(true);
    expect(second.headers['X-RateLimit-Remaining']).toBe('0');

    const third = createContext('strictRoute');
    try {
      guard.canActivate(third.context);
      expect.fail('Expected 429 Too Many Requests');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpException);
      expect((err as HttpException).getStatus()).toBe(
        HttpStatus.TOO_MANY_REQUESTS,
      );
      expect(third.headers['Retry-After']).toBeTruthy();
    }

    // Separate client IP has its own bucket
    const otherIp = createContext('strictRoute', '198.51.100.7');
    expect(guard.canActivate(otherIp.context)).toBe(true);
  });

  it('bypasses rate limiting when @SkipThrottle() is applied', () => {
    const guard = new ThrottlerGuard(new Reflector(), [
      { ttl: 60_000, limit: 1 },
    ]);

    for (let i = 0; i < 5; i += 1) {
      const { context, headers } = createContext('skippedRoute');
      expect(guard.canActivate(context)).toBe(true);
      expect(headers['X-RateLimit-Limit']).toBeUndefined();
    }
  });

  it('resets counters once the window expires', () => {
    vi.useFakeTimers();
    try {
      const guard = new ThrottlerGuard(new Reflector(), [
        { ttl: 1000, limit: 1 },
      ]);

      expect(guard.canActivate(createContext('defaultRoute').context)).toBe(
        true,
      );
      expect(() =>
        guard.canActivate(createContext('defaultRoute').context),
      ).toThrow(HttpException);

      vi.advanceTimersByTime(1001);
      expect(guard.canActivate(createContext('defaultRoute').context)).toBe(
        true,
      );
    } finally {
      vi.useRealTimers();
    }
  });
});
