import * as React from 'react';
import {
  AUTH_COOKIE_NAMES,
  DEFAULT_LOCALE,
  type SupportedLocale,
} from '@pms/shared';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';
import { Analytics } from '@vercel/analytics/next';
import { AppProviders } from '@/components/providers/app-providers';
import { getCachedMessages } from '@/i18n/cached-messages';
import { jetbrainsMono, notoSansArabic, plusJakartaSans } from './fonts';
import './globals.css';

const APP_BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

const LOCALE_INIT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )${AUTH_COOKIE_NAMES.LOCALE}=([^;]+)/);var l=m?decodeURIComponent(m[1]):'${DEFAULT_LOCALE}';if(l==='en'||l==='ar'){document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';}}catch(e){}})();`;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F7F9' },
    { media: '(prefers-color-scheme: dark)', color: '#0B1412' },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SupportedLocale;
  const isArabic = locale === 'ar';

  const brandName = isArabic ? 'إيرادي' : 'Eirady';
  const defaultTitle = isArabic
    ? 'إيرادي — الإدارة المالية الاحترافية للأملاك الإيجارية'
    : 'Eirady — Financial-First Property Management';
  const description = isArabic
    ? 'منصة إيرادي المالية لملاك العقارات في مصر: تتبع الإيجار المتوقع، التحصيل النقدي، المتأخرات، المصروفات، وصافي التدفق النقدي بدقة محاسبية.'
    : 'Financial-first property management SaaS for landlords in Egypt. Track expected rent, cash collections, arrears, expenses, and net cash flow in EGP.';

  return {
    metadataBase: new URL(APP_BASE_URL),
    applicationName: brandName,
    title: {
      default: defaultTitle,
      template: `%s | ${brandName}`,
    },
    description,
    keywords: isArabic
      ? [
          'إدارة العقارات',
          'تحصيل الإيجارات',
          'عقود الإيجار',
          'التدفق النقدي العقاري',
          'ملاك العقارات مصر',
          'إيرادي',
        ]
      : [
          'property management',
          'rental accounting',
          'Egypt landlords',
          'rent collection',
          'real estate cash flow',
          'Eirady',
        ],
    authors: [{ name: 'Eirady' }],
    creator: 'Eirady',
    publisher: 'Eirady',
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    openGraph: {
      type: 'website',
      locale: isArabic ? 'ar_EG' : 'en_US',
      alternateLocale: isArabic ? ['en_US'] : ['ar_EG'],
      siteName: brandName,
      title: defaultTitle,
      description,
    },
    twitter: {
      card: 'summary_large_image',
      title: defaultTitle,
      description,
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: brandName,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

async function LocaleProviderShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = (await getLocale()) as SupportedLocale;
  const messages = await getCachedMessages(locale);

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <AppProviders locale={locale}>{children}</AppProviders>
    </NextIntlClientProvider>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const defaultDir = DEFAULT_LOCALE === 'ar' ? 'rtl' : 'ltr';

  return (
    <html
      lang={DEFAULT_LOCALE}
      dir={defaultDir}
      className={`${notoSansArabic.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: LOCALE_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh overflow-x-hidden font-sans">
        <React.Suspense fallback={<div className="min-h-dvh bg-background" />}>
          <LocaleProviderShell>{children}</LocaleProviderShell>
        </React.Suspense>
        <Analytics />
      </body>
    </html>
  );
}
