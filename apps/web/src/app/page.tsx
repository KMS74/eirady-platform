import * as React from 'react';
import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@eirady/shared';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { MarketingHomePage } from '@/components/marketing/marketing-home-page';
import { JsonLd } from '@/components/seo/json-ld';
import {
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildSoftwareApplicationJsonLd,
  buildWebSiteJsonLd,
  SITE_DEFAULT_DESCRIPTION,
  SITE_DEFAULT_TITLE,
} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SupportedLocale;
  return buildPageMetadata({
    locale,
    path: '/',
    title: SITE_DEFAULT_TITLE[locale],
    description: SITE_DEFAULT_DESCRIPTION[locale],
    absoluteTitle: true,
  });
}

async function MarketingHomeAuthShell() {
  const locale = (await getLocale()) as SupportedLocale;
  const cookieStore = await cookies();
  const isAuthenticated = Boolean(
    cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value ||
      cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value,
  );

  return (
    <>
      <JsonLd data={buildOrganizationJsonLd(locale)} />
      <JsonLd data={buildWebSiteJsonLd(locale)} />
      <JsonLd data={buildSoftwareApplicationJsonLd(locale)} />
      <MarketingHomePage isAuthenticated={isAuthenticated} />
    </>
  );
}

export default function HomePage() {
  return (
    <React.Suspense fallback={<div className="min-h-dvh bg-transparent" />}>
      <MarketingHomeAuthShell />
    </React.Suspense>
  );
}
