import {
  AUTH_COOKIE_NAMES,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@pms/shared';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { UserGuideDocument } from '@/components/guide/user-guide-document';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SupportedLocale;
  const isArabic = locale === 'ar';

  return {
    title: isArabic ? 'دليل المستخدم النهائي (PDF)' : 'End-User Guide (PDF)',
    description: isArabic
      ? 'الدليل العملي الكامل لاستخدام منصة إيرادي لإدارة العقارات الإيجارية في مصر.'
      : 'Complete step-by-step handbook for landlords using Eirady property management SaaS.',
  };
}

interface GuidePageProps {
  searchParams: Promise<{ lang?: string }>;
}

export default async function GuidePage({ searchParams }: GuidePageProps) {
  const params = await searchParams;
  const activeLocale = (await getLocale()) as SupportedLocale;
  const requestedLang = params.lang;

  const guideLocale: SupportedLocale =
    requestedLang &&
    SUPPORTED_LOCALES.includes(requestedLang as SupportedLocale)
      ? (requestedLang as SupportedLocale)
      : activeLocale;

  const cookieStore = await cookies();
  const isAuthenticated = Boolean(
    cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value ||
      cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value,
  );

  return (
    <UserGuideDocument
      guideLocale={guideLocale}
      isAuthenticated={isAuthenticated}
    />
  );
}
