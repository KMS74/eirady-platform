import type { SupportedLocale } from '@eirady/shared';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { LegalDocumentView } from '@/components/marketing/legal-document-view';
import { LEGAL_CONTENT } from '@/lib/content/legal-content';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SupportedLocale;
  const doc = LEGAL_CONTENT[locale].terms;
  return buildPageMetadata({
    locale,
    path: '/terms',
    title: doc.title,
    description: doc.subtitle,
  });
}

export default function TermsPage() {
  return <LegalDocumentView slug="terms" />;
}
