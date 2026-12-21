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
import {
  DEFAULT_SEO_KEYWORDS,
  getDefaultOgImage,
  getSiteUrl,
  OG_IMAGE_PATH,
  SITE_BRAND_NAME,
  SITE_DEFAULT_DESCRIPTION,
  SITE_DEFAULT_TITLE,
} from '@/lib/seo';
import { jetbrainsMono, notoSansArabic, plusJakartaSans } from './fonts';
import './globals.css';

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

  const brandName = SITE_BRAND_NAME[locale];
  const defaultTitle = SITE_DEFAULT_TITLE[locale];
  const description = SITE_DEFAULT_DESCRIPTION[locale];
  const ogImage = getDefaultOgImage(locale);
  const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

  return {
    metadataBase: new URL(getSiteUrl()),
    applicationName: brandName,
    category: 'business',
    title: {
      default: defaultTitle,
      template: `%s | ${brandName}`,
    },
    description,
    keywords: DEFAULT_SEO_KEYWORDS[locale],
    authors: [{ name: 'Eirady', url: getSiteUrl() }],
    creator: 'Eirady',
    publisher: 'Eirady',
    alternates: {
      canonical: '/',
    },
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    openGraph: {
      type: 'website',
      url: '/',
      locale: isArabic ? 'ar_EG' : 'en_US',
      alternateLocale: isArabic ? ['en_US'] : ['ar_EG'],
      siteName: brandName,
      title: defaultTitle,
      description,
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: defaultTitle,
      description,
      images: [
        {
          url: OG_IMAGE_PATH,
          alt: ogImage.alt,
        },
      ],
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: brandName,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    ...(googleVerification
      ? {
          verification: {
            google: googleVerification,
          },
        }
      : {}),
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
