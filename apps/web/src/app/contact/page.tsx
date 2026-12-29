import * as React from 'react';
import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@eirady/shared';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingNavbar } from '@/components/marketing/marketing-navbar';
import { PublicPageHeader } from '@/components/marketing/public-page-header';
import { JsonLd } from '@/components/seo/json-ld';
import { Skeleton } from '@/components/ui/skeleton';
import { ContactFormSection } from '@/features/contact/contact-form-section';
import { CONTACT_CONTENT } from '@/lib/content/contact-content';
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildWebPageJsonLd,
  SITE_BRAND_NAME,
} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SupportedLocale;
  const copy = CONTACT_CONTENT[locale];
  return buildPageMetadata({
    locale,
    path: '/contact',
    title: copy.metaTitle,
    description: copy.metaDescription,
  });
}

async function ContactPageContent() {
  const locale = (await getLocale()) as SupportedLocale;
  const copy = CONTACT_CONTENT[locale];
  const cookieStore = await cookies();
  const isAuthenticated = Boolean(
    cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value ||
      cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value,
  );

  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-foreground">
      <JsonLd
        data={buildWebPageJsonLd({
          type: 'ContactPage',
          path: '/contact',
          title: copy.metaTitle,
          description: copy.metaDescription,
          locale,
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: SITE_BRAND_NAME[locale], path: '/' },
          { name: copy.metaTitle, path: '/contact' },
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
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
              <div className="grid gap-8 lg:grid-cols-12">
                <Skeleton className="h-[520px] rounded-2xl lg:col-span-8" />
                <Skeleton className="h-[360px] rounded-2xl lg:col-span-4" />
              </div>
            </div>
          }
        >
          <ContactFormSection isAuthenticated={isAuthenticated} />
        </React.Suspense>
      </main>
      <MarketingFooter isAuthenticated={isAuthenticated} hideCtaBand />
    </div>
  );
}

export default function ContactPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-16 sm:px-6 lg:px-8">
          <Skeleton className="h-10 w-64 rounded-xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      }
    >
      <ContactPageContent />
    </React.Suspense>
  );
}
