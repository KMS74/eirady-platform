import type {
  ApiErrorEntitlementMeta,
  ApiErrorResponse,
} from '@eirady/shared';
import { notifySessionExpired } from '@/lib/auth/session-events';
import { openUpgradeDialog } from '@/lib/billing/upgrade-events';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly details?: Record<string, string[]>;
  public readonly code?: string;
  public readonly entitlement?: ApiErrorEntitlementMeta;

  constructor(
    message: string,
    statusCode: number,
    details?: Record<string, string[]>,
    code?: string,
    entitlement?: ApiErrorEntitlementMeta,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.details = details;
    this.code = code;
    this.entitlement = entitlement;
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuthRefresh?: boolean;
}

let activeRefreshPromise: Promise<boolean> | null = null;

async function trySilentRefresh(): Promise<boolean> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      return res.ok;
    } catch {
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, skipAuthRefresh = false, headers, ...rest } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  const execute = async (): Promise<Response> =>
    fetch(`${API_BASE_URL}${normalizedPath}`, {
      ...rest,
      credentials: 'include',
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

  const isProtectedEndpoint =
    normalizedPath === '/auth/me' || !normalizedPath.startsWith('/auth/');

  let response = await execute();

  if (response.status === 401 && !skipAuthRefresh && isProtectedEndpoint) {
    const refreshed = await trySilentRefresh();
    if (refreshed) {
      response = await execute();
    }
  }

  if (response.status === 401 && isProtectedEndpoint) {
    notifySessionExpired();
  }

  if (!response.ok) {
    let parsedError: ApiErrorResponse | null = null;
    try {
      parsedError = (await response.json()) as ApiErrorResponse;
    } catch {
      parsedError = null;
    }

    const message =
      parsedError?.details?.validation?.join(' • ') ??
      parsedError?.message ??
      `Request failed (${response.status})`;

    if (response.status === 402) {
      openUpgradeDialog({
        code: parsedError?.code,
        message,
        entitlement: parsedError?.entitlement,
      });
    }

    throw new ApiClientError(
      message,
      response.status,
      parsedError?.details,
      parsedError?.code,
      parsedError?.entitlement,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function buildQueryString(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).length > 0) {
      searchParams.set(key, String(value));
    }
  }
  const qs = searchParams.toString();
  return qs.length > 0 ? `?${qs}` : '';
}
