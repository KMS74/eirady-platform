import {
  type CanActivate,
  type DynamicModule,
  type ExecutionContext,
  Global,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Module,
  Optional,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AppRequest, AppResponse } from '../types/http.types.js';

export interface ThrottlerConfig {
  name?: string;
  ttl: number;
  limit: number;
}

export type ThrottleOverrides = Record<string, { limit: number; ttl: number }>;
export type SkipThrottleOptions = Record<string, boolean>;

export const THROTTLER_OPTIONS_TOKEN = Symbol('EIRADY_THROTTLER_OPTIONS');
const THROTTLE_METADATA_KEY = 'eirady:throttle';
const SKIP_THROTTLE_METADATA_KEY = 'eirady:skip_throttle';

const DEFAULT_THROTTLER_NAME = 'default';
const MAX_TRACKED_KEYS = 20_000;

interface ThrottleBucket {
  count: number;
  expiresAt: number;
}

/**
 * Native ESM drop-in replacement for `@nestjs/throttler`.
 * `@nestjs/throttler@6.x` is compiled as CommonJS and calls `require('@nestjs/common')`,
 * which fails with `ERR_REQUIRE_ESM` on Vercel's Node runtime against pure-ESM NestJS 12.
 */
export function Throttle(
  options: ThrottleOverrides,
): MethodDecorator & ClassDecorator {
  return SetMetadata(THROTTLE_METADATA_KEY, options);
}

export function SkipThrottle(
  skip: SkipThrottleOptions = { [DEFAULT_THROTTLER_NAME]: true },
): MethodDecorator & ClassDecorator {
  return SetMetadata(SKIP_THROTTLE_METADATA_KEY, skip);
}

@Injectable()
export class ThrottlerGuard implements CanActivate {
  private readonly buckets = new Map<string, ThrottleBucket>();
  private readonly throttlers: ReadonlyArray<Required<ThrottlerConfig>>;

  constructor(
    private readonly reflector: Reflector,
    @Optional()
    @Inject(THROTTLER_OPTIONS_TOKEN)
    options?: ReadonlyArray<ThrottlerConfig>,
  ) {
    const configured =
      options && options.length > 0 ? options : [{ ttl: 60_000, limit: 120 }];
    this.throttlers = configured.map((item) => ({
      name: item.name ?? DEFAULT_THROTTLER_NAME,
      ttl: item.ttl,
      limit: item.limit,
    }));
  }

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') {
      return true;
    }

    const targets = [context.getHandler(), context.getClass()];
    const skipConfig =
      this.reflector.getAllAndOverride<SkipThrottleOptions | undefined>(
        SKIP_THROTTLE_METADATA_KEY,
        targets,
      );
    const overrides =
      this.reflector.getAllAndOverride<ThrottleOverrides | undefined>(
        THROTTLE_METADATA_KEY,
        targets,
      );

    const http = context.switchToHttp();
    const req = http.getRequest<AppRequest>();
    const res = http.getResponse<AppResponse>();

    const tracker = this.resolveTracker(req);
    const routeKey = `${context.getClass().name}:${context.getHandler().name}`;
    const now = Date.now();

    for (const throttler of this.throttlers) {
      if (skipConfig?.[throttler.name] === true) {
        continue;
      }

      const override = overrides?.[throttler.name];
      const limit = override?.limit ?? throttler.limit;
      const ttl = override?.ttl ?? throttler.ttl;
      const key = `${throttler.name}:${routeKey}:${tracker}`;

      const bucket = this.increment(key, ttl, now);
      const remaining = Math.max(0, limit - bucket.count);
      const resetSeconds = Math.max(
        1,
        Math.ceil((bucket.expiresAt - now) / 1000),
      );
      const suffix =
        throttler.name === DEFAULT_THROTTLER_NAME ? '' : `-${throttler.name}`;

      res.setHeader(`X-RateLimit-Limit${suffix}`, String(limit));
      res.setHeader(`X-RateLimit-Remaining${suffix}`, String(remaining));
      res.setHeader(`X-RateLimit-Reset${suffix}`, String(resetSeconds));

      if (bucket.count > limit) {
        res.setHeader(`Retry-After${suffix}`, String(resetSeconds));
        throw new HttpException(
          'ThrottlerException: Too Many Requests',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    return true;
  }

  private resolveTracker(req: AppRequest): string {
    return req.ip || req.socket?.remoteAddress || 'unknown';
  }

  private increment(key: string, ttlMs: number, now: number): ThrottleBucket {
    const existing = this.buckets.get(key);
    if (existing && existing.expiresAt > now) {
      existing.count += 1;
      return existing;
    }

    if (this.buckets.size >= MAX_TRACKED_KEYS) {
      this.evictExpired(now);
    }

    const fresh: ThrottleBucket = {
      count: 1,
      expiresAt: now + ttlMs,
    };
    this.buckets.set(key, fresh);
    return fresh;
  }

  private evictExpired(now: number): void {
    for (const [k, bucket] of this.buckets) {
      if (bucket.expiresAt <= now) {
        this.buckets.delete(k);
      }
    }
    if (this.buckets.size >= MAX_TRACKED_KEYS) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey !== undefined) {
        this.buckets.delete(oldestKey);
      }
    }
  }
}

@Global()
@Module({})
export class ThrottlerModule {
  static forRoot(
    options:
      | ReadonlyArray<ThrottlerConfig>
      | { throttlers: ReadonlyArray<ThrottlerConfig> },
  ): DynamicModule {
    const throttlers =
      'throttlers' in options ? options.throttlers : options;
    return {
      module: ThrottlerModule,
      providers: [
        {
          provide: THROTTLER_OPTIONS_TOKEN,
          useValue: throttlers,
        },
        ThrottlerGuard,
      ],
      exports: [THROTTLER_OPTIONS_TOKEN, ThrottlerGuard],
    };
  }
}
