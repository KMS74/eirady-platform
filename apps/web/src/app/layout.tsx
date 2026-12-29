import * as React from 'react';
import {
  AUTH_COOKIE_NAMES,
  DEFAULT_LOCALE,
  type SupportedLocale,
} from '@eirady/shared';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';
import { Analytics } from '@vercel/analytics/next';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import {
  AppProviders,
  LocaleProviders,
} from '@/components/providers/app-providers';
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
import { jetbrainsMono, notoSansArabic, outfit } from './fonts';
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

function RootShellFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background px-4 py-12 text-foreground"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute inset-0 bg-[radial-gradient(hsl(var(--foreground)/0.045)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,#000_20%,transparent_100%)]" />
        <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400/14 blur-3xl dark:bg-emerald-500/16 sm:h-80 sm:w-80" />
      </div>

      <div className="glass-panel flex w-full max-w-xs flex-col items-center rounded-2xl px-6 py-8 text-center sm:max-w-sm sm:px-8 sm:py-9">
        <div className="relative mb-6 flex items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute -inset-2.5 animate-pulse rounded-2xl bg-brand/15 blur-md"
          />
          <BrandLogoMark size="lg" className="relative h-14 w-14 rounded-2xl" />
        </div>

        <div
          aria-hidden="true"
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
        >
          <div className="animate-verify-indeterminate h-full w-2/5 rounded-full bg-linear-to-r from-emerald-600 via-emerald-400 to-teal-400" />
        </div>
      </div>
    </div>
  );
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
      <LocaleProviders locale={locale}>{children}</LocaleProviders>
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
      className={`${notoSansArabic.variable} ${outfit.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: LOCALE_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh overflow-x-hidden font-sans">
        <AppProviders>
          <React.Suspense fallback={<RootShellFallback />}>
            <LocaleProviderShell>{children}</LocaleProviderShell>
          </React.Suspense>
        </AppProviders>
        <Analytics />
      </body>
    </html>
  );
}
