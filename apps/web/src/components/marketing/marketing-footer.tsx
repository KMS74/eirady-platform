'use client';

import type { SupportedLocale } from '@pms/shared';
import { Download } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import { Button } from '@/components/ui/button';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';

export interface MarketingFooterProps {
  isAuthenticated: boolean;
}

export function MarketingFooter({ isAuthenticated }: MarketingFooterProps) {
  const locale = useLocale() as SupportedLocale;
  const tApp = useTranslations('app');
  const content = MARKETING_CONTENT[locale];
  const cta = content.finalCta;
  const footer = content.footer;

  return (
    <>
      {/* Clean Final CTA Band */}
      <section className="border-t border-white/[0.08] bg-[#0E151D] py-12 text-white sm:py-16">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-xl space-y-2">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {cta.title}
            </h2>
            <p className="text-sm leading-relaxed text-slate-300/85">
              {cta.subtitle}
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              render={
                <Link href={isAuthenticated ? '/dashboard' : '/register'} />
              }
              nativeButton={false}
              size="lg"
              className="h-11 w-full bg-emerald-400 bg-none px-6 text-sm font-semibold text-slate-950 shadow-md hover:bg-emerald-300 hover:brightness-100 sm:w-auto"
            >
              {isAuthenticated ? cta.primaryAuth : cta.primaryGuest}
            </Button>

            <Button
              render={<a href={content.guideSection.primaryPdfHref} download />}
              nativeButton={false}
              variant="outline"
              size="lg"
              className="h-11 w-full gap-2 border-white/15 bg-white/[0.04] px-5 text-sm font-medium text-white hover:border-white/25 hover:bg-white/[0.09] hover:text-white sm:w-auto"
            >
              <Download className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{cta.secondaryPdf}</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Simple Footer */}
      <footer className="border-t border-border bg-card text-card-foreground">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <BrandLogoMark size="sm" />
              <span className="font-display text-sm font-bold text-foreground">
                {tApp('brand')}
              </span>
            </div>
            <p className="max-w-md text-xs text-muted-foreground">
              {footer.description}
            </p>
            <p className="text-xs text-muted-foreground">{footer.copyright}</p>
          </div>

          <div className="flex flex-col items-start gap-3 md:items-end">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
              <Link href="/pricing" className="hover:text-foreground">
                {footer.pricingLabel}
              </Link>
              <Link href="/guide" className="hover:text-foreground">
                {footer.webGuideLabel}
              </Link>
              <a
                href="/docs/eirady-user-guide-ar.pdf"
                download
                className="hover:text-foreground"
              >
                {footer.arabicPdfLabel}
              </a>
              <a
                href="/docs/eirady-user-guide-en.pdf"
                download
                className="hover:text-foreground"
              >
                {footer.englishPdfLabel}
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
              <Link href="/terms" className="hover:text-foreground">
                {footer.termsLabel}
              </Link>
              <Link href="/privacy" className="hover:text-foreground">
                {footer.privacyLabel}
              </Link>
              <Link href="/refund-policy" className="hover:text-foreground">
                {footer.refundLabel}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
