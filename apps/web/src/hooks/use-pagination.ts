'use client';

import * as React from 'react';
import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  type PageSizeOption,
} from '@pms/shared';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export interface UsePaginationOptions {
  defaultLimit?: PageSizeOption;
  allowedLimits?: readonly number[];
}

export interface UsePaginationResult {
  page: number;
  limit: number;
  setPage: (nextPage: number) => void;
  setLimit: (nextLimit: number) => void;
  resetPage: () => void;
}

function parsePositiveInt(raw: string | null): number | null {
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1 || String(parsed) !== raw.trim()) {
    return null;
  }
  return parsed;
}

export function usePagination(
  options: UsePaginationOptions = {},
): UsePaginationResult {
  const defaultLimit = options.defaultLimit ?? DEFAULT_PAGE_SIZE;
  const allowedLimits = options.allowedLimits ?? PAGE_SIZE_OPTIONS;

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawPage = searchParams.get('page');
  const rawLimit = searchParams.get('limit');

  const page = parsePositiveInt(rawPage) ?? 1;
  const parsedLimit = parsePositiveInt(rawLimit);
  const limit =
    parsedLimit !== null && allowedLimits.includes(parsedLimit)
      ? parsedLimit
      : defaultLimit;

  const updateParams = React.useCallback(
    (nextPage: number, nextLimit: number) => {
      const safePage = Math.max(1, Math.floor(nextPage));
      const safeLimit = allowedLimits.includes(nextLimit)
        ? nextLimit
        : defaultLimit;

      const params = new URLSearchParams(searchParams.toString());

      if (safePage <= 1) {
        params.delete('page');
      } else {
        params.set('page', String(safePage));
      }

      if (safeLimit === defaultLimit) {
        params.delete('limit');
      } else {
        params.set('limit', String(safeLimit));
      }

      const qs = params.toString();
      const target = qs ? `${pathname}?${qs}` : pathname;
      router.replace(target, { scroll: false });
    },
    [allowedLimits, defaultLimit, pathname, router, searchParams],
  );

  const setPage = React.useCallback(
    (nextPage: number) => {
      if (nextPage === page) return;
      updateParams(nextPage, limit);
    },
    [limit, page, updateParams],
  );

  const setLimit = React.useCallback(
    (nextLimit: number) => {
      if (nextLimit === limit && page === 1) return;
      updateParams(1, nextLimit);
    },
    [limit, page, updateParams],
  );

  const resetPage = React.useCallback(() => {
    if (page === 1) return;
    updateParams(1, limit);
  }, [limit, page, updateParams]);

  return {
    page,
    limit,
    setPage,
    setLimit,
    resetPage,
  };
}
