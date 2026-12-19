import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@pms/shared';
import { ChevronDown } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingNavbar } from '@/components/marketing/marketing-navbar';
import { PricingComparisonMatrix } from '@/components/marketing/pricing-comparison-matrix';
import { PricingPlansInteractive } from '@/components/marketing/pricing-plans-interactive';
import { PRICING_CONTENT } from '@/lib/content/pricing-content';

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as SupportedLocale;
  const copy = PRICING_CONTENT[locale];
  return {
    title: copy.metaTitle,
    description: copy.metaDescription,
  };
}

export default async function PricingPage() {
  const locale = (await getLocale()) as SupportedLocale;
  const copy = PRICING_CONTENT[locale];
  const cookieStore = await cookies();
  const isAuthenticated = Boolean(
    cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value ||
      cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value,
  );

  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-foreground">
      <MarketingNavbar isAuthenticated={isAuthenticated} />

      <main className="flex-1">
        {/* Hero & Plan Grid */}
        <section className="border-b border-border/80 py-10 sm:py-16">
          <div className="mx-auto max-w-6xl space-y-8 px-4 sm:space-y-10 sm:px-6 lg:px-8">
            <div className="max-w-3xl space-y-3">
              <div className="glass-subtle inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
                <span className="h-2 w-2 shrink-0 rounded-full bg-brand" />
                <span>{copy.headerBadge}</span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
                {copy.title}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {copy.subtitle}
              </p>
            </div>

            <PricingPlansInteractive isAuthenticated={isAuthenticated} />
          </div>
        </section>

        {/* Detailed Comparison Ledger Matrix (Mobile Tabbed Cards + Desktop Sticky Table) */}
        <section className="border-b border-border/80 bg-card/30 py-12 sm:py-20">
          <div className="mx-auto max-w-6xl space-y-6 px-4 sm:space-y-8 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {copy.comparisonTitle}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {copy.comparisonSubtitle}
              </p>
            </div>

            <PricingComparisonMatrix />
          </div>
        </section>

        {/* Billing & Subscription Accordion FAQ */}
        <section className="py-12 sm:py-20">
          <div className="mx-auto max-w-3xl space-y-6 px-4 sm:space-y-8 sm:px-6 lg:px-8">
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {copy.faqTitle}
              </h2>
              <p className="text-sm text-muted-foreground sm:text-base">
                {copy.faqSubtitle}
              </p>
            </div>

            <div className="glass-panel divide-y divide-border/80 overflow-hidden rounded-2xl">
              {copy.faqs.map((faq, idx) => (
                <details
                  key={faq.question}
                  open={idx === 0}
                  className="group"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 text-start font-display text-sm font-bold text-foreground transition-colors hover:bg-brand/[0.04] sm:p-6 sm:text-base [&::-webkit-details-marker]:hidden">
                    <span>{faq.question}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 group-open:text-brand" />
                  </summary>
                  <div className="px-4 pb-5 pt-0 text-xs leading-relaxed text-muted-foreground sm:px-6 sm:pb-6 sm:text-sm">
                    {faq.answer}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}
