import { Fragment } from 'react';
import {
  AUTH_COOKIE_NAMES,
  PLAN_CODES,
  type SupportedLocale,
} from '@pms/shared';
import { Check, Minus } from 'lucide-react';
import type { Metadata } from 'next';
import { getLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingNavbar } from '@/components/marketing/marketing-navbar';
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
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <MarketingNavbar isAuthenticated={isAuthenticated} />

      <main className="flex-1">
        {/* Hero & Plan Grid */}
        <section className="border-b border-border/80 py-12 sm:py-16">
          <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-brand" />
                <span>{copy.headerBadge}</span>
              </div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {copy.title}
              </h1>
              <p className="text-base leading-relaxed text-muted-foreground">
                {copy.subtitle}
              </p>
            </div>

            <PricingPlansInteractive isAuthenticated={isAuthenticated} />
          </div>
        </section>

        {/* Detailed Comparison Ledger Table */}
        <section className="border-b border-border/80 bg-muted/20 py-14 sm:py-18">
          <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {copy.comparisonTitle}
              </h2>
              <p className="text-sm text-muted-foreground sm:text-base">
                {copy.comparisonSubtitle}
              </p>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[720px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="w-2/5 px-5 py-4 text-start font-display text-xs font-bold text-foreground sm:text-sm">
                      {copy.comparisonTitle}
                    </th>
                    {PLAN_CODES.map((code) => (
                      <th
                        key={code}
                        className="px-4 py-4 text-center font-display text-xs font-bold text-foreground sm:text-sm"
                      >
                        {copy.plans[code].name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {copy.comparisonGroups.map((group) => (
                    <Fragment key={group.title}>
                      <tr className="border-y border-border/80 bg-muted/30">
                        <td
                          colSpan={5}
                          className="px-5 py-2.5 text-xs font-bold text-foreground"
                        >
                          {group.title}
                        </td>
                      </tr>
                      {group.rows.map((row) => (
                        <tr
                          key={row.label}
                          className="border-b border-border/60 last:border-b-0 hover:bg-muted/20"
                        >
                          <td className="px-5 py-3.5 text-xs font-medium text-foreground sm:text-sm">
                            <span className="inline-flex flex-wrap items-center gap-2">
                              <span>{row.label}</span>
                              {row.roadmap ? (
                                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                                  {copy.roadmapBadge}
                                </span>
                              ) : null}
                            </span>
                          </td>
                          {PLAN_CODES.map((code) => {
                            const val = row.values[code];
                            return (
                              <td
                                key={code}
                                className="px-4 py-3.5 text-center text-xs tabular-nums"
                              >
                                {typeof val === 'boolean' ? (
                                  val ? (
                                    <Check
                                      aria-label="Included"
                                      className="mx-auto h-4 w-4 text-brand"
                                    />
                                  ) : (
                                    <Minus
                                      aria-label="Not included"
                                      className="mx-auto h-4 w-4 text-muted-foreground/45"
                                    />
                                  )
                                ) : (
                                  <span className="font-semibold text-foreground">
                                    {val}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Billing & Subscription FAQ */}
        <section className="py-14 sm:py-18">
          <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {copy.faqTitle}
              </h2>
              <p className="text-sm text-muted-foreground sm:text-base">
                {copy.faqSubtitle}
              </p>
            </div>

            <div className="divide-y divide-border rounded-2xl border border-border bg-card">
              {copy.faqs.map((faq) => (
                <div key={faq.question} className="space-y-2 p-5 sm:p-6">
                  <h3 className="font-display text-sm font-bold text-foreground sm:text-base">
                    {faq.question}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}
