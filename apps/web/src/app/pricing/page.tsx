import * as React from 'react';
import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@eirady/shared';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { CachedPricingSections } from '@/components/marketing/cached-pricing-sections';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingNavbar } from '@/components/marketing/marketing-navbar';
import { PricingPlansInteractive } from '@/components/marketing/pricing-plans-interactive';
import { PublicPageHeader } from '@/components/marketing/public-page-header';
import { JsonLd } from '@/components/seo/json-ld';
import { Skeleton } from '@/components/ui/skeleton';
import { PRICING_CONTENT } from '@/lib/content/pricing-content';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  buildSoftwareApplicationJsonLd,
  SITE_BRAND_NAME,
} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SupportedLocale;
  const copy = PRICING_CONTENT[locale];
  return buildPageMetadata({
    locale,
    path: '/pricing',
    title: copy.metaTitle,
    description: copy.metaDescription,
  });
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
      <JsonLd data={buildSoftwareApplicationJsonLd(locale)} />
      <JsonLd data={buildFaqJsonLd(copy.faqs)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: SITE_BRAND_NAME[locale], path: '/' },
          { name: copy.metaTitle, path: '/pricing' },
        ])}
      />
      <MarketingNavbar isAuthenticated={isAuthenticated} />

      <main id="main-content" className="flex-1">
        <PublicPageHeader
          meta={copy.headerBadge}
          title={copy.title}
          subtitle={copy.subtitle}
        />

        <section className="border-b border-border/80 py-10 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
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
