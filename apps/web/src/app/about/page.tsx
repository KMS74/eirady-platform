import * as React from 'react';
import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@eirady/shared';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { CachedAboutContent } from '@/components/marketing/cached-about-content';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingNavbar } from '@/components/marketing/marketing-navbar';
import { JsonLd } from '@/components/seo/json-ld';
import { Skeleton } from '@/components/ui/skeleton';
import { ABOUT_CONTENT } from '@/lib/content/about-content';
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildWebPageJsonLd,
  SITE_BRAND_NAME,
} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SupportedLocale;
  const copy = ABOUT_CONTENT[locale];
  return buildPageMetadata({
    locale,
    path: '/about',
    title: copy.metaTitle,
    description: copy.metaDescription,
  });
}

async function AboutPageContent() {
  const locale = (await getLocale()) as SupportedLocale;
  const copy = ABOUT_CONTENT[locale];
  const cookieStore = await cookies();
  const isAuthenticated = Boolean(
    cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value ||
      cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value,
  );

  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-foreground">
      <JsonLd
        data={buildWebPageJsonLd({
          type: 'AboutPage',
          path: '/about',
          title: copy.metaTitle,
          description: copy.metaDescription,
          locale,
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: SITE_BRAND_NAME[locale], path: '/' },
          { name: copy.metaTitle, path: '/about' },
        ])}
      />
      <MarketingNavbar isAuthenticated={isAuthenticated} />
      <main id="main-content" className="flex-1">
        <CachedAboutContent locale={locale} />
      </main>
      <MarketingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}

export default function AboutPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-16 sm:px-6 lg:px-8">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      }
    >
      <AboutPageContent />
    </React.Suspense>
  );
}
