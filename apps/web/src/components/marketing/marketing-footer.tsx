'use client';

import type { SupportedLocale } from '@eirady/shared';
import { ArrowLeft, ArrowRight, MessageSquare } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import {
  AmbientParallaxOrb,
  MotionReveal,
} from '@/components/motion/motion-primitives';
import { Button } from '@/components/ui/button';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';

export interface MarketingFooterProps {
  isAuthenticated: boolean;
  hideCtaBand?: boolean;
}

export function MarketingFooter({
  isAuthenticated,
  hideCtaBand = false,
}: MarketingFooterProps) {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const tApp = useTranslations('app');
  const content = MARKETING_CONTENT[locale];
  const cta = content.finalCta;
  const footer = content.footer;
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;

  return (
    <>
      {!hideCtaBand ? (
        <section className="relative overflow-hidden border-t border-emerald-400/15 bg-[#0F2D27] py-14 text-white sm:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-size-[44px_44px] mask-[radial-gradient(ellipse_75%_80%_at_50%_50%,#000_30%,transparent_100%)]"
          />
          <AmbientParallaxOrb
            offset={-30}
            className="-top-24 start-[15%] h-64 w-64 bg-emerald-400/18"
          />
          <MotionReveal className="relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
            <div className="max-w-xl space-y-3">
              <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {cta.title}
              </h2>
              <p className="text-sm leading-relaxed text-emerald-100/80 sm:text-base">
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
                className="h-12 w-full gap-2 bg-emerald-400 px-6 text-sm font-semibold text-[#062019] shadow-md hover:bg-emerald-300 sm:w-auto"
              >
                <span>
                  {isAuthenticated ? cta.primaryAuth : cta.primaryGuest}
                </span>
                <DirectionalArrow className="h-4 w-4" aria-hidden="true" />
              </Button>

              <Button
                render={<Link href="/contact" />}
                nativeButton={false}
                variant="outline"
                size="lg"
                className="h-12 w-full gap-2 border-white/20 bg-white/5 px-5 text-sm font-medium text-white hover:border-emerald-300/40 hover:bg-white/10 hover:text-white sm:w-auto"
              >
                <MessageSquare
                  className="h-4 w-4 shrink-0 text-emerald-300"
                  aria-hidden="true"
                />
                <span>{cta.secondaryContact}</span>
              </Button>
            </div>
          </MotionReveal>
        </section>
      ) : null}

      <footer className="border-t border-border bg-card text-card-foreground">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-12">
            {/* Brand Column */}
            <div className="space-y-4 md:col-span-4">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <BrandLogoMark size="sm" />
                <span
                  translate="no"
                  className="font-display text-base font-bold text-foreground"
                >
                  {tApp('brand')}
                </span>
              </Link>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {footer.description}
              </p>
              <p className="text-xs font-medium text-brand">
                {footer.egyptBadge}
              </p>
            </div>

            {/* Product */}
            <div className="space-y-3 md:col-span-2">
              <h3 className="font-display text-xs font-bold text-foreground">
                {footer.columns.product}
              </h3>
              <ul className="space-y-2.5 text-xs text-muted-foreground sm:text-sm">
                <li>
                  <Link
                    href="/#how-it-works"
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.howItWorksLabel}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#financial-engine"
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.engineLabel}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/pricing"
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.pricingLabel}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#mobile-app"
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.mobileAppLabel}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Company & Support */}
            <div className="space-y-3 md:col-span-2">
              <h3 className="font-display text-xs font-bold text-foreground">
                {footer.columns.company}
              </h3>
              <ul className="space-y-2.5 text-xs text-muted-foreground sm:text-sm">
                <li>
                  <Link
                    href="/about"
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.aboutLabel}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/faq"
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.faqLabel}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact"
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.contactLabel}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Resources */}
            <div className="space-y-3 md:col-span-2">
              <h3 className="font-display text-xs font-bold text-foreground">
                {footer.columns.resources}
              </h3>
              <ul className="space-y-2.5 text-xs text-muted-foreground sm:text-sm">
                <li>
                  <Link
                    href="/guide"
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.webGuideLabel}
                  </Link>
                </li>
                <li>
                  <a
                    href="/docs/eirady-user-guide-ar.pdf"
                    download
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.arabicPdfLabel}
                  </a>
                </li>
                <li>
                  <a
                    href="/docs/eirady-user-guide-en.pdf"
                    download
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.englishPdfLabel}
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div className="space-y-3 md:col-span-2">
              <h3 className="font-display text-xs font-bold text-foreground">
                {footer.columns.legal}
              </h3>
              <ul className="space-y-2.5 text-xs text-muted-foreground sm:text-sm">
                <li>
                  <Link
                    href="/terms"
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.termsLabel}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy"
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.privacyLabel}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/refund-policy"
                    className="transition-colors hover:text-foreground"
                  >
                    {footer.refundLabel}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-border/80 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
            <p>{footer.copyright}</p>
          </div>
        </div>
      </footer>
    </>
  );
}
