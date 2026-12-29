import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import type {
  ApiErrorEntitlementMeta,
  ApiErrorResponse,
} from '@eirady/shared';
import { Prisma } from '@prisma/client';
import type { AppRequest, AppResponse } from '@/common/types/http.types.js';
import { captureApiException } from '@/observability/sentry.js';

@Injectable()
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<AppResponse>();
    const request = ctx.getRequest<AppRequest>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'Internal Server Error';
    let code: string | undefined;
    let message = 'An unexpected error occurred';
    let details: Record<string, string[]> | undefined;
    let entitlement: ApiErrorEntitlementMeta | undefined;

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const resBody = exception.getResponse();
      if (typeof resBody === 'string') {
        message = resBody;
        error = HttpStatus[statusCode] ?? 'Error';
      } else if (typeof resBody === 'object' && resBody !== null) {
        const record = resBody as Record<string, unknown>;
        error =
          typeof record['error'] === 'string'
            ? record['error']
            : (HttpStatus[statusCode] ?? 'Error');
        if (typeof record['code'] === 'string') {
          code = record['code'];
        }
        if (
          record['entitlement'] &&
          typeof record['entitlement'] === 'object'
        ) {
          entitlement = record['entitlement'] as ApiErrorEntitlementMeta;
        }
        if (Array.isArray(record['message'])) {
          message = 'Validation failed';
          details = {
            validation: record['message'].map((item) => String(item)),
          };
        } else if (typeof record['message'] === 'string') {
          message = record['message'];
        }
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') {
        statusCode = HttpStatus.CONFLICT;
        error = 'Conflict';
        message = 'A record with the same unique value already exists';
      } else if (exception.code === 'P2003') {
        statusCode = HttpStatus.BAD_REQUEST;
        error = 'Bad Request';
        message = 'Invalid related resource reference';
      } else if (exception.code === 'P2025') {
        statusCode = HttpStatus.NOT_FOUND;
        error = 'Not Found';
        message = 'Requested resource was not found';
      } else {
        this.logger.error(
          `Unhandled Prisma error ${exception.code}: ${exception.message}`,
        );
      }
    } else if (
      exception instanceof Prisma.PrismaClientUnknownRequestError &&
      exception.message.includes('leases_no_overlapping_active_per_unit')
    ) {
      statusCode = HttpStatus.CONFLICT;
      error = 'Conflict';
      message = 'An active lease already overlaps this date range for the unit';
    } else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    }

    const rawUrl = request.originalUrl || request.url || '/';
    const safePath = rawUrl.split('?')[0] || '/';

    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const requestIdHeader =
        response.getHeader('X-Request-Id') ?? request.headers['x-request-id'];
      const requestId =
        typeof requestIdHeader === 'string'
          ? requestIdHeader
          : Array.isArray(requestIdHeader)
            ? requestIdHeader[0]
            : undefined;
      captureApiException(exception, {
        requestId,
        path: safePath,
        method: request.method,
      });
    }

    if (response.headersSent) {
      return;
    }

    const payload: ApiErrorResponse = {
      statusCode,
      error,
      ...(code ? { code } : {}),
      message,
      ...(details ? { details } : {}),
      ...(entitlement ? { entitlement } : {}),
      timestamp: new Date().toISOString(),
      path: safePath,
    };

    response.status(statusCode).json(payload);
  }
}
