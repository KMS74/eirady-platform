import * as React from 'react';
import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@pms/shared';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { CachedPricingSections } from '@/components/marketing/cached-pricing-sections';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingNavbar } from '@/components/marketing/marketing-navbar';
import { PricingPlansInteractive } from '@/components/marketing/pricing-plans-interactive';
import { Skeleton } from '@/components/ui/skeleton';
import { PRICING_CONTENT } from '@/lib/content/pricing-content';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SupportedLocale;
  const copy = PRICING_CONTENT[locale];
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
  };
}

async function PricingPageContent() {
  const locale = (await getLocale()) as SupportedLocale;
  const copy = PRICING_CONTENT[locale];
  const cookieStore = await cookies();
  const isAuthenticated = Boolean(
    cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value ||
      cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value,
  );

  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-foreground">
      <MarketingNavbar isAuthenticated={isAuthenticated} />

      <main className="flex-1">
        {/* Hero & Plan Grid */}
        <section className="border-b border-border/80 py-10 sm:py-16">
          <div className="mx-auto max-w-6xl space-y-8 px-4 sm:space-y-10 sm:px-6 lg:px-8">
            <div className="max-w-3xl space-y-3">
              <div className="glass-subtle inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
                <span className="h-2 w-2 shrink-0 rounded-full bg-brand" />
                <span>{copy.headerBadge}</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
                {copy.title}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {copy.subtitle}
              </p>
            </div>

            <PricingPlansInteractive isAuthenticated={isAuthenticated} />
          </div>
        </section>

        <CachedPricingSections locale={locale} />
      </main>

      <MarketingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}

export default function PricingPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-16 sm:px-6 lg:px-8">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      }
    >
      <PricingPageContent />
    </React.Suspense>
  );
}
