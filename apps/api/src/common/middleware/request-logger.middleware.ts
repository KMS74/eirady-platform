import { Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import type {
  AppNextFunction,
  AppRequest,
  AppResponse,
} from '@/common/types/http.types.js';

const httpLogger = new Logger('HTTP');

export function createRequestLoggerMiddleware(options?: {
  silent?: boolean;
}) {
  const silent = options?.silent ?? false;

  return function requestLoggerMiddleware(
    req: AppRequest,
    res: AppResponse,
    next: AppNextFunction,
  ): void {
    const incomingId = req.headers['x-request-id'];
    const requestId =
      typeof incomingId === 'string' && incomingId.trim().length > 0
        ? incomingId.trim().slice(0, 64)
        : randomUUID();

    res.setHeader('X-Request-Id', requestId);

    const startedAt = Date.now();
    res.on('finish', () => {
      if (silent) {
        return;
      }
      const durationMs = Date.now() - startedAt;
      const message = JSON.stringify({
        requestId,
        method: req.method,
        path: req.originalUrl.split('?')[0],
        statusCode: res.statusCode,
        durationMs,
      });
      if (res.statusCode >= 500) {
        httpLogger.error(message);
      } else if (res.statusCode >= 400) {
        httpLogger.warn(message);
      } else {
        httpLogger.log(message);
      }
    });

    next();
  };
}

export const requestLoggerMiddleware = createRequestLoggerMiddleware();
