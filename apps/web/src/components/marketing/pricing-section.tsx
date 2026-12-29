'use client';

import type { SupportedLocale } from '@eirady/shared';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';
import { PRICING_CONTENT } from '@/lib/content/pricing-content';
import { PricingPlansInteractive } from './pricing-plans-interactive';

export interface PricingSectionProps {
  isAuthenticated: boolean;
}

export function PricingSection({ isAuthenticated }: PricingSectionProps) {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const pricing = PRICING_CONTENT[locale];
  const preview = MARKETING_CONTENT[locale].pricingPreview;
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;

  return (
    <section
      id="pricing"
      className="scroll-mt-20 border-b border-border/80 bg-background py-16 sm:py-22"
    >
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:space-y-10 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-2.5">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {pricing.title}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {pricing.subtitle}
          </p>
        </div>

        <PricingPlansInteractive isAuthenticated={isAuthenticated} />

        <div className="flex justify-center pt-1">
          <Button
            render={<Link href="/pricing" />}
            nativeButton={false}
            variant="outline"
            size="lg"
            className="h-auto min-h-10 w-full gap-2 whitespace-normal px-6 py-2.5 text-center text-sm sm:w-auto"
          >
            <span>{preview.viewFullComparison}</span>
            <DirectionalArrow className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}
