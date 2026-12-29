'use client';

import * as React from 'react';
import {
  PAGE_SIZE_OPTIONS,
  type PaginationMeta,
  type SupportedLocale,
} from '@eirady/shared';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface DataTablePaginationProps {
  meta?: PaginationMeta;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  isFetching?: boolean;
  pageSizeOptions?: readonly number[];
  className?: string;
}

type PageToken = number | 'ellipsis-start' | 'ellipsis-end';

function buildPageTokens(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const tokens: PageToken[] = [1];

  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    tokens.push('ellipsis-start');
  }

  for (let p = windowStart; p <= windowEnd; p += 1) {
    tokens.push(p);
  }

  if (windowEnd < totalPages - 1) {
    tokens.push('ellipsis-end');
  }

  tokens.push(totalPages);
  return tokens;
}

export function DataTablePagination({
  meta,
  page,
  limit,
  onPageChange,
  onLimitChange,
  isFetching = false,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  className,
}: DataTablePaginationProps) {
  const t = useTranslations('common.pagination');
  const locale = useLocale() as SupportedLocale;

  const total = meta?.total ?? 0;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const currentPage = Math.min(Math.max(1, page), totalPages);

  React.useEffect(() => {
    if (meta && meta.totalPages > 0 && page > meta.totalPages) {
      onPageChange(meta.totalPages);
    }
  }, [meta, onPageChange, page]);

  if (!meta) {
    return null;
  }

  const from = total === 0 ? 0 : (currentPage - 1) * limit + 1;
  const to = total === 0 ? 0 : Math.min(currentPage * limit, total);

  const canPrevious = currentPage > 1;
  const canNext = currentPage < totalPages;
  const pageTokens = buildPageTokens(currentPage, totalPages);

  return (
    <div
      className={cn(
        'flex flex-col gap-3 border-t border-border/60 bg-muted/20 px-4 py-3 md:flex-row md:flex-wrap md:items-center md:justify-between',
        isFetching && 'opacity-75 transition-opacity',
        className,
      )}
    >
      {/* Left / Start: range summary + rows-per-page selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start">
        <p className="text-xs text-muted-foreground tabular-nums">
          {t('showing', { from, to, total })}
        </p>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {t('rowsPerPage')}
          </span>
          <Select
            items={Object.fromEntries(
              pageSizeOptions.map((size) => [String(size), String(size)]),
            )}
            value={String(limit)}
            onValueChange={(value) => {
              if (value) onLimitChange(Number(value));
            }}
          >
            <SelectTrigger
              className="h-9 w-[74px] text-xs tabular-nums sm:h-8"
              aria-label={t('rowsPerPage')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {pageSizeOptions.map((size) => (
                <SelectItem
                  key={size}
                  value={String(size)}
                  className="text-xs tabular-nums"
                >
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Right / End: page navigation buttons */}
      <div className="flex items-center justify-between gap-1 md:justify-end">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="hidden h-8 w-8 md:inline-flex"
            disabled={!canPrevious}
            onClick={() => onPageChange(1)}
            aria-label={t('firstPage')}
          >
            <ChevronsLeft className="h-4 w-4 rtl:rotate-180" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9 sm:h-8 sm:w-8"
            disabled={!canPrevious}
            onClick={() => onPageChange(currentPage - 1)}
            aria-label={t('previousPage')}
          >
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
          </Button>
        </div>

        {/* Mobile / small tablet compact indicator */}
        <span className="px-2 text-xs font-medium text-muted-foreground tabular-nums md:hidden">
          {t('pageOf', { page: currentPage, totalPages })}
        </span>

        {/* Desktop numbered page buttons */}
        <div className="hidden items-center gap-1 md:flex">
          {pageTokens.map((token) =>
            typeof token === 'number' ? (
              <Button
                key={token}
                type="button"
                variant={token === currentPage ? 'default' : 'outline'}
                size="sm"
                className="h-8 min-w-8 px-2 text-xs tabular-nums"
                aria-current={token === currentPage ? 'page' : undefined}
                onClick={() => onPageChange(token)}
              >
                {token}
              </Button>
            ) : (
              <span
                key={token}
                aria-hidden
                className="flex h-8 w-6 items-center justify-center text-xs text-muted-foreground"
              >
                …
              </span>
            ),
          )}
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9 sm:h-8 sm:w-8"
            disabled={!canNext}
            onClick={() => onPageChange(currentPage + 1)}
            aria-label={t('nextPage')}
          >
            <ChevronRight className="h-4 w-4 rtl:rotate-180" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="hidden h-8 w-8 md:inline-flex"
            disabled={!canNext}
            onClick={() => onPageChange(totalPages)}
            aria-label={t('lastPage')}
          >
            <ChevronsRight className="h-4 w-4 rtl:rotate-180" />
          </Button>
        </div>
      </div>
    </div>
  );
}
