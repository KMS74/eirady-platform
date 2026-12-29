import type { SupportedLocale } from '@eirady/shared';
import { MessageSquare, ShieldCheck } from 'lucide-react';
import { cacheLife, cacheTag } from 'next/cache';
import Link from 'next/link';
import { PublicPageHeader } from '@/components/marketing/public-page-header';
import { MotionReveal } from '@/components/motion/motion-primitives';
import { Button } from '@/components/ui/button';
import { LEGAL_CONTENT, type LegalDocSlug } from '@/lib/content/legal-content';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';
import { cn } from '@/lib/utils';

export async function CachedLegalArticle({
  slug,
  locale,
}: {
  slug: LegalDocSlug;
  locale: SupportedLocale;
}) {
  'use cache';
  cacheLife('days');
  cacheTag('legal-content', `legal-${slug}-${locale}`);

  const doc = LEGAL_CONTENT[locale][slug];
  const footerCopy = MARKETING_CONTENT[locale].footer;
  const isArabic = locale === 'ar';

  const tabs: readonly { id: LegalDocSlug; href: string; label: string }[] = [
    { id: 'terms', href: '/terms', label: footerCopy.termsLabel },
    { id: 'privacy', href: '/privacy', label: footerCopy.privacyLabel },
    { id: 'refund', href: '/refund-policy', label: footerCopy.refundLabel },
  ];

  const contactHref =
    slug === 'refund' ? '/contact?topic=BILLING_SUPPORT' : '/contact';

  return (
    <main id="main-content" className="flex-1">
      <PublicPageHeader
        meta={doc.lastUpdated}
        title={doc.title}
        subtitle={doc.subtitle}
      >
        <nav
          aria-label="Legal documents"
          className="glass-subtle grid grid-cols-1 gap-1.5 rounded-xl p-1.5 sm:inline-flex"
        >
          {tabs.map((tab) => {
            const active = tab.id === slug;
            return (
              <Link
                key={tab.id}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-lg px-3.5 py-2 text-center text-xs font-semibold transition-colors',
                  active
                    ? 'bg-brand text-brand-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </PublicPageHeader>

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <MotionReveal>
          <article className="glass-panel space-y-7 rounded-2xl p-6 sm:space-y-8 sm:p-10">
          <div className="flex items-start gap-3 rounded-xl border border-border/80 bg-muted/45 p-4 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-brand"
              aria-hidden="true"
            />
            <p>{doc.reviewNotice}</p>
          </div>

          <div className="space-y-6 sm:space-y-7">
            {doc.sections.map((section) => (
              <section key={section.heading} className="space-y-2.5">
                <h2 className="font-display text-base font-bold text-foreground sm:text-lg">
                  {section.heading}
                </h2>
                {section.paragraphs.map((p) => (
                  <p
                    key={p}
                    className="max-w-[70ch] text-xs leading-relaxed text-muted-foreground sm:text-sm"
                  >
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>

          <div className="flex flex-col items-start justify-between gap-4 border-t border-border/80 pt-6 sm:flex-row sm:items-center">
            <p className="text-xs text-muted-foreground sm:text-sm">
              {isArabic
                ? 'هل لديك استفسار حول هذه السياسة أو طلب خاص بحسابك؟'
                : 'Have a question about this policy or a request regarding your account?'}
            </p>
            <Button
              render={<Link href={contactHref} />}
              nativeButton={false}
              variant="outline"
              size="sm"
              className="shrink-0 gap-1.5"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isArabic ? 'تواصل مع الفريق' : 'Contact Eirady'}</span>
            </Button>
          </div>
          </article>
        </MotionReveal>
      </div>
    </main>
  );
}
