import * as Sentry from '@sentry/nestjs';

let sentryEnabled = false;

export function initApiSentry(): void {
  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn) {
    return;
  }

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 0,
    beforeSend(event) {
      if (event.request) {
        delete event.request.cookies;
        delete event.request.data;
        if (event.request.headers) {
          delete event.request.headers['cookie'];
          delete event.request.headers['authorization'];
          delete event.request.headers['x-api-key'];
        }
      }
      return event;
    },
  });

  sentryEnabled = true;
}

export function captureApiException(
  exception: unknown,
  context?: { requestId?: string; path?: string; method?: string },
): void {
  if (!sentryEnabled) {
    return;
  }

  Sentry.withScope((scope) => {
    if (context?.requestId) {
      scope.setTag('request_id', context.requestId);
    }
    if (context?.path) {
      scope.setTag('http.path', context.path);
    }
    if (context?.method) {
      scope.setTag('http.method', context.method);
    }
    Sentry.captureException(exception);
  });
}
