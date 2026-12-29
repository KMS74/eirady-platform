import * as React from 'react';
import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@eirady/shared';
import { getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { CachedLegalArticle } from '@/components/marketing/cached-legal-article';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingNavbar } from '@/components/marketing/marketing-navbar';
import { Skeleton } from '@/components/ui/skeleton';
import type { LegalDocSlug } from '@/lib/content/legal-content';

async function LegalDocumentContent({ slug }: { slug: LegalDocSlug }) {
  const locale = (await getLocale()) as SupportedLocale;
  const cookieStore = await cookies();
  const isAuthenticated = Boolean(
    cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value ||
      cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value,
  );

  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-foreground">
      <MarketingNavbar isAuthenticated={isAuthenticated} />
      <CachedLegalArticle slug={slug} locale={locale} />
      <MarketingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}

export function LegalDocumentView({ slug }: { slug: LegalDocSlug }) {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-3xl space-y-6 px-4 py-14 sm:px-6 lg:px-8">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <Skeleton className="h-[480px] w-full rounded-2xl" />
        </div>
      }
    >
      <LegalDocumentContent slug={slug} />
    </React.Suspense>
  );
}
