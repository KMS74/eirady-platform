import {
  ORDERED_PLANS,
  type PlanCode,
  type SupportedLocale,
} from '@eirady/shared';
import type { Metadata } from 'next';

export const OG_IMAGE_PATH = '/brand/og-social-preview.png';
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const BRAND_LOGO_PATH = '/brand/eirady-icon-512.png';

export const SITE_BRAND_NAME: Record<SupportedLocale, string> = {
  ar: 'إيرادي',
  en: 'Eirady',
};

export const SITE_DEFAULT_TITLE: Record<SupportedLocale, string> = {
  ar: 'إيرادي — الإدارة المالية الاحترافية للأملاك الإيجارية',
  en: 'Eirady — Financial-First Property Management',
};

export const SITE_DEFAULT_DESCRIPTION: Record<SupportedLocale, string> = {
  ar: 'منصة إيرادي المالية لملاك العقارات في مصر: تتبع الإيجار المتوقع، التحصيل النقدي، المتأخرات، المصروفات، وصافي التدفق النقدي بدقة محاسبية.',
  en: 'Financial-first property management SaaS for landlords in Egypt. Track expected rent, cash collections, arrears, expenses, and net cash flow in EGP.',
};

export const OG_IMAGE_ALT: Record<SupportedLocale, string> = {
  ar: 'إيرادي — منصة الإدارة المالية الاحترافية للأملاك الإيجارية في مصر',
  en: 'Eirady — Financial-First Property Management SaaS for Landlords in Egypt',
};

export const DEFAULT_SEO_KEYWORDS: Record<SupportedLocale, string[]> = {
  ar: [
    'إيرادي',
    'برنامج إدارة العقارات مصر',
    'نظام إدارة الأملاك الإيجارية',
    'تحصيل الإيجارات',
    'تتبع عقود الإيجار',
    'جداول استحقاق الإيجار',
    'التدفق النقدي العقاري',
    'حساب صافي عائد العقار',
    'إدارة التأمينات والمصروفات العقارية',
    'ملاك العقارات مصر',
  ],
  en: [
    'Eirady',
    'property management software Egypt',
    'rental accounting SaaS',
    'landlord rent collection Egypt',
    'real estate cash flow EGP',
    'rental ledger software',
    'lease and arrears tracking',
    'security deposit tracking',
    'property profitability reports',
    'Arabic property management platform',
  ],
};

function normalizeOrigin(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

/**
 * Resolves the canonical public origin for metadataBase, sitemap, robots, and JSON-LD.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_APP_URL;
  if (explicit && explicit.trim().length > 0) {
    return normalizeOrigin(explicit);
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProd && vercelProd.trim().length > 0) {
    return normalizeOrigin(vercelProd);
  }

  const vercelPreview = process.env.VERCEL_URL;
  if (vercelPreview && vercelPreview.trim().length > 0) {
    return normalizeOrigin(vercelPreview);
  }

  return 'http://localhost:3000';
}

export function getDefaultOgImage(locale: SupportedLocale) {
  return {
    url: OG_IMAGE_PATH,
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    type: 'image/png',
    alt: OG_IMAGE_ALT[locale],
  };
}

export interface BuildPageMetadataOptions {
  locale: SupportedLocale;
  path: string;
  title: string;
  description: string;
  keywords?: string[];
  /** Set true on the homepage where the title already includes the brand name. */
  absoluteTitle?: boolean;
  noIndex?: boolean;
}

/**
 * Builds complete Next.js Metadata for public routes so inner pages never lose
 * canonical URLs, Open Graph tags, or Twitter Cards through shallow merging.
 */
export function buildPageMetadata({
  locale,
  path,
  title,
  description,
  keywords,
  absoluteTitle = false,
  noIndex = false,
}: BuildPageMetadataOptions): Metadata {
  const brandName = SITE_BRAND_NAME[locale];
  const canonicalPath = path.startsWith('/') ? path : `/${path}`;
  const socialTitle = absoluteTitle ? title : `${title} | ${brandName}`;
  const ogImage = getDefaultOgImage(locale);

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'website',
      url: canonicalPath,
      siteName: brandName,
      locale: locale === 'ar' ? 'ar_EG' : 'en_US',
      alternateLocale: locale === 'ar' ? ['en_US'] : ['ar_EG'],
      title: socialTitle,
      description,
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [
        {
          url: OG_IMAGE_PATH,
          alt: ogImage.alt,
        },
      ],
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: false,
          },
        }
      : {}),
  };
}

export function buildOrganizationJsonLd(locale: SupportedLocale) {
  const siteUrl = getSiteUrl();
  const isArabic = locale === 'ar';
  const rawSupportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  const supportEmail = rawSupportEmail
    ? rawSupportEmail.replace(/^mailto:/i, '').trim()
    : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteUrl}/#organization`,
    name: SITE_BRAND_NAME[locale],
    alternateName: isArabic ? 'Eirady' : 'إيرادي',
    url: siteUrl,
    logo: {
      '@type': 'ImageObject',
      url: `${siteUrl}${BRAND_LOGO_PATH}`,
      width: 512,
      height: 512,
    },
    image: `${siteUrl}${OG_IMAGE_PATH}`,
    description: SITE_DEFAULT_DESCRIPTION[locale],
    areaServed: {
      '@type': 'Country',
      name: 'Egypt',
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        url: `${siteUrl}/contact`,
        ...(supportEmail ? { email: supportEmail } : {}),
        availableLanguage: ['Arabic', 'English'],
      },
    ],
  };
}

export function buildWebSiteJsonLd(locale: SupportedLocale) {
  const siteUrl = getSiteUrl();

  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: SITE_BRAND_NAME[locale],
    alternateName: locale === 'ar' ? 'Eirady' : 'إيرادي',
    url: siteUrl,
    description: SITE_DEFAULT_DESCRIPTION[locale],
    inLanguage: ['ar-EG', 'en'],
    publisher: {
      '@id': `${siteUrl}/#organization`,
    },
  };
}

const PLAN_LABELS: Record<SupportedLocale, Record<PlanCode, string>> = {
  ar: {
    FREE: 'الباقة المجانية (حتى 3 وحدات)',
    STARTER: 'الباقة الأساسية Starter (حتى 6 وحدات)',
    PRO: 'الباقة الاحترافية Pro (حتى 25 وحدة)',
    BUSINESS: 'باقة الأعمال Business (حتى 100 وحدة)',
  },
  en: {
    FREE: 'Free Plan (up to 3 units)',
    STARTER: 'Starter Plan (up to 6 units)',
    PRO: 'Pro Plan (up to 25 units)',
    BUSINESS: 'Business Plan (up to 100 units)',
  },
};

export function buildSoftwareApplicationJsonLd(locale: SupportedLocale) {
  const siteUrl = getSiteUrl();
  const isArabic = locale === 'ar';

  const offers = ORDERED_PLANS.map((plan) => ({
    '@type': 'Offer',
    name: PLAN_LABELS[locale][plan.code],
    price: plan.priceEgp.MONTHLY,
    priceCurrency: 'EGP',
    availability: 'https://schema.org/InStock',
    url: `${siteUrl}/pricing`,
  }));

  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${siteUrl}/#software`,
    name: SITE_BRAND_NAME[locale],
    alternateName: isArabic ? 'Eirady' : 'إيرادي',
    applicationCategory: 'BusinessApplication',
    applicationSubCategory: 'Property Management & Rental Accounting',
    operatingSystem: 'Web',
    url: siteUrl,
    image: `${siteUrl}${OG_IMAGE_PATH}`,
    screenshot: `${siteUrl}${OG_IMAGE_PATH}`,
    description: SITE_DEFAULT_DESCRIPTION[locale],
    inLanguage: ['ar-EG', 'en'],
    featureList: isArabic
      ? [
          'توليد جداول استحقاق الإيجار الشهري تلقائياً',
          'توزيع الدفعات الجزئية على الأقدم أولاً (FIFO) أو يدوياً',
          'عزل حساب أمانات التأمين عن إيرادات الإيجار',
          '6 تقارير مالية فورية مع تصدير Excel و CSV',
          'إيصالات سداد جاهزة للطباعة والمشاركة عبر واتساب',
          'دعم كامل للغتين العربية والإنجليزية والجنيه المصري',
        ]
      : [
          'Automated monthly rent schedule generation',
          'Oldest-first (FIFO) and manual partial payment allocation',
          'Isolated security deposit liability ledger',
          '6 live financial reports with Excel (.xlsx) and CSV exports',
          'Printable payment receipts with WhatsApp sharing',
          'Native Arabic RTL and English LTR interface in EGP',
        ],
    offers,
    publisher: {
      '@id': `${siteUrl}/#organization`,
    },
  };
}

export function buildFaqJsonLd(
  items: readonly { question: string; answer: string }[],
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export function buildBreadcrumbJsonLd(
  items: readonly { name: string; path: string }[],
) {
  const siteUrl = getSiteUrl();

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.path === '/' ? siteUrl : `${siteUrl}${item.path}`,
    })),
  };
}

export function buildWebPageJsonLd({
  type,
  path,
  title,
  description,
  locale,
}: {
  type: 'AboutPage' | 'ContactPage' | 'TechArticle';
  path: string;
  title: string;
  description: string;
  locale: SupportedLocale;
}) {
  const siteUrl = getSiteUrl();
  const url = path === '/' ? siteUrl : `${siteUrl}${path}`;

  return {
    '@context': 'https://schema.org',
    '@type': type,
    ...(type === 'TechArticle' ? { headline: title } : { name: title }),
    description,
    url,
    inLanguage: locale === 'ar' ? 'ar-EG' : 'en',
    isPartOf: {
      '@id': `${siteUrl}/#website`,
    },
    publisher: {
      '@id': `${siteUrl}/#organization`,
    },
  };
}
