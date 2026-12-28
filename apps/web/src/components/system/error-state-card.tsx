'use client';

import * as React from 'react';
import * as Sentry from '@sentry/nextjs';
import {
  AlertTriangle,
  Check,
  Copy,
  Home,
  LayoutDashboard,
  RotateCcw,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { toast } from 'sonner';
import { EIRADY_EASE } from '@/components/motion/motion-primitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { StatusPageShell } from './status-page-shell';

export interface ErrorStateCardProps {
  error: Error & { digest?: string };
  reset: () => void;
  /** 'standalone' wraps in full-viewport StatusPageShell; 'inline' renders inside an existing layout (e.g. DashboardShell). */
  variant?: 'standalone' | 'inline';
}

export function ErrorStateCard({
  error,
  reset,
  variant = 'standalone',
}: ErrorStateCardProps) {
  const t = useTranslations('systemPages.error');
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      Sentry.captureException(error);
    }
  }, [error]);

  const handleCopyDigest = async () => {
    if (!error.digest) return;
    try {
      await navigator.clipboard.writeText(error.digest);
      setCopied(true);
      toast.success(t('copiedToast'));
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const isInline = variant === 'inline';

  const body = (
    <div
      role="alert"
      className="flex flex-col items-center text-center"
    >
      {/* Destructive Emblem */}
      <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-destructive/25 bg-destructive/10 text-destructive shadow-[0_8px_24px_-8px_hsl(var(--destructive)/0.35)]">
        <AlertTriangle className="h-8 w-8" aria-hidden="true" />
      </div>

      {/* Status Badge */}
      <Badge variant="destructive" className="mb-3 px-3 py-1 text-xs">
        {t('badge')}
      </Badge>

      {/* Heading & Copy */}
      <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {isInline ? t('dashboardTitle') : t('title')}
      </h1>
      <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
        {isInline ? t('dashboardDescription') : t('description')}
      </p>

      {/* Optional Error Reference Pill */}
      {error.digest ? (
        <div className="glass-subtle mt-5 inline-flex max-w-full items-center gap-2 rounded-xl px-3 py-1.5 text-xs">
          <span className="shrink-0 font-medium text-muted-foreground">
            {t('referenceLabel')}:
          </span>
          <code
            dir="ltr"
            className="truncate font-mono text-[11px] font-semibold text-foreground tabular-nums"
          >
            {error.digest}
          </code>
          <button
            type="button"
            onClick={() => void handleCopyDigest()}
            aria-label={t('copyAriaLabel')}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      ) : null}

      {/* Responsive Primary & Secondary Actions */}
      <div className="mt-7 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center sm:justify-center">
        <Button
          type="button"
          size="lg"
          onClick={() => reset()}
          className="w-full sm:w-auto"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>{t('retryCta')}</span>
        </Button>

        {isInline ? (
          <Button
            render={<Link href="/dashboard" />}
            nativeButton={false}
            variant="outline"
            size="lg"
            className="w-full sm:w-auto"
          >
            <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
            <span>{t('dashboardCta')}</span>
          </Button>
        ) : (
          <Button
            render={<Link href="/" />}
            nativeButton={false}
            variant="outline"
            size="lg"
            className="w-full sm:w-auto"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>{t('homeCta')}</span>
          </Button>
        )}
      </div>

      {/* Support Hint */}
      <p className="mt-6 text-xs text-muted-foreground/90">
        {t('supportHint')}
      </p>
    </div>
  );

  if (isInline) {
    return (
      <div className="flex min-h-[55vh] w-full items-center justify-center py-6 sm:py-10">
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.3, ease: EIRADY_EASE }}
          className="w-full max-w-lg"
        >
          <div className={cn('glass-panel overflow-hidden rounded-2xl')}>
            <div
              aria-hidden="true"
              className="h-1 w-full bg-linear-to-r from-destructive via-rose-500 to-amber-500"
            />
            <div className="p-5 sm:p-8">{body}</div>
          </div>
        </motion.div>
      </div>
    );
  }

  return <StatusPageShell tone="destructive">{body}</StatusPageShell>;
}
