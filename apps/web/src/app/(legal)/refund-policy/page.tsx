import type { SupportedLocale } from '@pms/shared';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { LegalDocumentView } from '@/components/marketing/legal-document-view';
import { LEGAL_CONTENT } from '@/lib/content/legal-content';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SupportedLocale;
  const doc = LEGAL_CONTENT[locale].refund;
  return { title: doc.title, description: doc.subtitle };
}

export default function RefundPolicyPage() {
  return <LegalDocumentView slug="refund" />;
}
