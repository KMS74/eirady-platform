import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@pms/shared';
import { getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingNavbar } from '@/components/marketing/marketing-navbar';
import { LEGAL_CONTENT, type LegalDocSlug } from '@/lib/content/legal-content';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';

export async function LegalDocumentView({ slug }: { slug: LegalDocSlug }) {
  const locale = (await getLocale()) as SupportedLocale;
  const doc = LEGAL_CONTENT[locale][slug];
  const footerCopy = MARKETING_CONTENT[locale].footer;
  const cookieStore = await cookies();
  const isAuthenticated = Boolean(
    cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value ||
      cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value,
  );

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <MarketingNavbar isAuthenticated={isAuthenticated} />

      <main className="flex-1 py-12 sm:py-16">
        <article className="mx-auto max-w-3xl space-y-8 px-4 sm:px-6 lg:px-8">
          <header className="space-y-3 border-b border-border pb-6">
            <p className="text-xs font-medium text-brand">{doc.lastUpdated}</p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
              {doc.title}
            </h1>
            <p className="text-base text-muted-foreground">{doc.subtitle}</p>
            <div className="flex flex-wrap gap-3 pt-2 text-xs font-medium text-muted-foreground">
              <Link href="/terms" className="hover:text-foreground underline-offset-4 hover:underline">
                {footerCopy.termsLabel}
              </Link>
              <span>•</span>
              <Link href="/privacy" className="hover:text-foreground underline-offset-4 hover:underline">
                {footerCopy.privacyLabel}
              </Link>
              <span>•</span>
              <Link href="/refund-policy" className="hover:text-foreground underline-offset-4 hover:underline">
                {footerCopy.refundLabel}
              </Link>
            </div>
          </header>

          <div className="rounded-xl border border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
            {doc.reviewNotice}
          </div>

          <div className="space-y-7">
            {doc.sections.map((section) => (
              <section key={section.heading} className="space-y-2.5">
                <h2 className="font-display text-lg font-bold text-foreground">
                  {section.heading}
                </h2>
                {section.paragraphs.map((p) => (
                  <p
                    key={p}
                    className="text-sm leading-relaxed text-muted-foreground"
                  >
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </article>
      </main>

      <MarketingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}
