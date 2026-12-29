'use client';

import type { SupportedLocale } from '@eirady/shared';
import { AlertTriangle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useCurrentUser } from '@/features/auth/hooks';

export function PendingDeletionBanner() {
  const { data: user } = useCurrentUser();
  const t = useTranslations('settings.privacy');
  const locale = useLocale() as SupportedLocale;

  if (!user?.deletionScheduledAt) {
    return null;
  }

  const formattedDate = new Date(user.deletionScheduledAt).toLocaleDateString(
    locale === 'ar' ? 'ar-EG' : 'en-US',
    { year: 'numeric', month: 'short', day: 'numeric' },
  );

  return (
    <div
      role="alert"
      className="border-b border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs text-destructive print:hidden sm:px-6"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-2 font-medium sm:items-center">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" />
          <span>{t('bannerMessage', { date: formattedDate })}</span>
        </div>
        <Link
          href="/settings?tab=privacy"
          className="shrink-0 py-1 font-semibold underline underline-offset-4 hover:opacity-80"
        >
          {t('bannerCta')}
        </Link>
      </div>
    </div>
  );
}
