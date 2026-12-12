import type { SupportedLocale } from '@pms/shared';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import {
  DM_Sans,
  Noto_Kufi_Arabic,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import { AppProviders } from '@/components/providers/app-providers';
import './globals.css';

const notoKufiArabic = Noto_Kufi_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-kufi-arabic',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const APP_BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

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

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = (await getLocale()) as SupportedLocale;
  const messages = await getMessages();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <html
      lang={locale}
      dir={dir}
      suppressHydrationWarning
      className={`${notoKufiArabic.variable} ${plusJakartaSans.variable} ${dmSans.variable}`}
    >
      <body className="min-h-screen font-sans">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AppProviders locale={locale}>{children}</AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
