import * as React from 'react';
import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@eirady/shared';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { FaqDirectory } from '@/components/marketing/faq-directory';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingNavbar } from '@/components/marketing/marketing-navbar';
import { PublicPageHeader } from '@/components/marketing/public-page-header';
import { JsonLd } from '@/components/seo/json-ld';
import { Skeleton } from '@/components/ui/skeleton';
import { FAQ_CONTENT } from '@/lib/content/faq-content';
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  SITE_BRAND_NAME,
} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SupportedLocale;
  const copy = FAQ_CONTENT[locale];
  return buildPageMetadata({
    locale,
    path: '/faq',
    title: copy.metaTitle,
    description: copy.metaDescription,
  });
}

async function FaqPageContent() {
  const locale = (await getLocale()) as SupportedLocale;
  const copy = FAQ_CONTENT[locale];
  const cookieStore = await cookies();
  const isAuthenticated = Boolean(
    cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value ||
      cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value,
  );

  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-foreground">
      <JsonLd data={buildFaqJsonLd(copy.items)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: SITE_BRAND_NAME[locale], path: '/' },
          { name: copy.metaTitle, path: '/faq' },
        ])}
      />
      <MarketingNavbar isAuthenticated={isAuthenticated} />
      <main id="main-content" className="flex-1">
        <PublicPageHeader
          meta={copy.headerMeta}
          title={copy.title}
          subtitle={copy.subtitle}
        />
        <React.Suspense
          fallback={
            <div className="mx-auto max-w-4xl space-y-4 px-4 py-12">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-72 w-full rounded-2xl" />
            </div>
          }
        >
          <FaqDirectory />
        </React.Suspense>
      </main>
      <MarketingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}

export default function FaqPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-6 px-4 py-16 sm:px-6 lg:px-8">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      }
    >
      <FaqPageContent />
    </React.Suspense>
  );
}
