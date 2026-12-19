import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@pms/shared';
import { ShieldCheck } from 'lucide-react';
import { getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingNavbar } from '@/components/marketing/marketing-navbar';
import { LEGAL_CONTENT, type LegalDocSlug } from '@/lib/content/legal-content';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';
import { cn } from '@/lib/utils';

export async function LegalDocumentView({ slug }: { slug: LegalDocSlug }) {
  const locale = (await getLocale()) as SupportedLocale;
  const doc = LEGAL_CONTENT[locale][slug];
  const footerCopy = MARKETING_CONTENT[locale].footer;
  const cookieStore = await cookies();
  const isAuthenticated = Boolean(
    cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value ||
      cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value,
  );

  const tabs: readonly { id: LegalDocSlug; href: string; label: string }[] = [
    { id: 'terms', href: '/terms', label: footerCopy.termsLabel },
    { id: 'privacy', href: '/privacy', label: footerCopy.privacyLabel },
    { id: 'refund', href: '/refund-policy', label: footerCopy.refundLabel },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-foreground">
      <MarketingNavbar isAuthenticated={isAuthenticated} />

      <main className="flex-1 py-8 sm:py-14">
        <div className="mx-auto max-w-3xl space-y-6 px-4 sm:px-6 lg:px-8">
          {/* Legal Document Switcher Pills */}
          <nav
            aria-label="Legal documents"
            className="glass-subtle flex flex-wrap gap-1.5 rounded-xl p-1.5 sm:inline-flex"
          >
            {tabs.map((tab) => {
              const active = tab.id === slug;
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className={cn(
                    'flex-1 rounded-lg px-3.5 py-2 text-center text-xs font-semibold transition-colors sm:flex-none',
                    active
                      ? 'bg-brand text-brand-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          <article className="glass-panel space-y-7 rounded-2xl p-5 sm:space-y-8 sm:p-9">
            <header className="space-y-2.5 border-b border-border/80 pb-6">
              <p className="text-xs font-semibold text-brand">
                {doc.lastUpdated}
              </p>
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {doc.title}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {doc.subtitle}
              </p>
            </header>

            <div className="flex items-start gap-3 rounded-xl border border-border/80 bg-muted/45 p-4 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <p>{doc.reviewNotice}</p>
            </div>

            <div className="space-y-6 sm:space-y-7">
              {doc.sections.map((section) => (
                <section key={section.heading} className="space-y-2">
                  <h2 className="font-display text-base font-bold text-foreground sm:text-lg">
                    {section.heading}
                  </h2>
                  {section.paragraphs.map((p) => (
                    <p
                      key={p}
                      className="text-xs leading-relaxed text-muted-foreground sm:text-sm"
                    >
                      {p}
                    </p>
                  ))}
                </section>
              ))}
            </div>
          </article>
        </div>
      </main>

      <MarketingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}
