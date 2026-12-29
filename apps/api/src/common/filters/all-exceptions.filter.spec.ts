import { vi } from 'vitest';
import { ArgumentsHost, NotFoundException } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

describe('AllExceptionsFilter', () => {
  function createHttpHost(options: {
    url: string;
    originalUrl?: string;
    headersSent?: boolean;
  }) {
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const response = {
      headersSent: options.headersSent ?? false,
      getHeader: vi.fn().mockReturnValue('req-123'),
      status,
    };
    const request = {
      url: options.url,
      originalUrl: options.originalUrl ?? options.url,
      method: 'GET',
      headers: {},
    };

    const host = {
      switchToHttp: () => ({
        getResponse: () => response,
        getRequest: () => request,
      }),
    } as unknown as ArgumentsHost;

    return { host, status, json };
  }

  it('strips sensitive query parameters from error response path (H8)', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHttpHost({
      url: '/api/v1/billing/trial-extension-requests/review?token=super_secret_token',
    });

    filter.catch(new NotFoundException('Invalid token'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        path: '/api/v1/billing/trial-extension-requests/review',
      }),
    );
  });

  it('does not attempt to send JSON when response headers are already sent (H1)', () => {
    const filter = new AllExceptionsFilter();
    const { host, status, json } = createHttpHost({
      url: '/api/v1/account/export',
      headersSent: true,
    });

    expect(() =>
      filter.catch(new Error('Stream aborted mid-zip'), host),
    ).not.toThrow();
    expect(status).not.toHaveBeenCalled();
    expect(json).not.toHaveBeenCalled();
  });
});
