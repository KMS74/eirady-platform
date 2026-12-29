import type { SupportedLocale } from '@eirady/shared';
import { ArrowLeft, ArrowRight, MessageSquare } from 'lucide-react';
import { cacheLife, cacheTag } from 'next/cache';
import Link from 'next/link';
import { PricingComparisonMatrix } from '@/components/marketing/pricing-comparison-matrix';
import { MotionReveal } from '@/components/motion/motion-primitives';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { PRICING_CONTENT } from '@/lib/content/pricing-content';

export async function CachedPricingSections({
  locale,
}: {
  locale: SupportedLocale;
}) {
  'use cache';
  cacheLife('days');
  cacheTag('pricing-content', `pricing-${locale}`);

  const copy = PRICING_CONTENT[locale];
  const isArabic = locale === 'ar';
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;

  return (
    <>
      {/* Detailed Comparison Ledger Matrix */}
      <section className="border-b border-border/80 bg-card/30 py-12 sm:py-20">
        <div className="mx-auto max-w-6xl space-y-6 px-4 sm:space-y-8 sm:px-6 lg:px-8">
          <MotionReveal className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {copy.comparisonTitle}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {copy.comparisonSubtitle}
            </p>
          </MotionReveal>

          <MotionReveal delay={0.08}>
            <PricingComparisonMatrix />
          </MotionReveal>
        </div>
      </section>

      {/* Billing & Subscription Base UI Accordion FAQ */}
      <section className="py-12 sm:py-20">
        <div className="mx-auto max-w-3xl space-y-6 px-4 sm:space-y-8 sm:px-6 lg:px-8">
          <MotionReveal className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {copy.faqTitle}
              </h2>
              <p className="text-sm text-muted-foreground sm:text-base">
                {copy.faqSubtitle}
              </p>
            </div>
            <Button
              render={<Link href="/faq?category=pricing-billing" />}
              nativeButton={false}
              variant="ghost"
              size="sm"
              className="w-fit gap-1.5 text-brand hover:text-brand"
            >
              <span>{isArabic ? 'كل الأسئلة الشائعة' : 'View all FAQs'}</span>
              <DirectionalArrow className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </MotionReveal>

          <MotionReveal delay={0.08}>
            <div className="glass-panel rounded-2xl px-5 py-2 sm:px-6">
              <Accordion defaultValue={[copy.faqs[0]?.question ?? '']}>
                {copy.faqs.map((faq) => (
                  <AccordionItem key={faq.question} value={faq.question}>
                    <AccordionTrigger className="font-display text-sm sm:text-base">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-xs sm:text-sm">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </MotionReveal>

          <MotionReveal delay={0.12}>
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border/80 bg-card/70 p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="space-y-1">
                <p className="font-display text-sm font-bold text-foreground sm:text-base">
                  {isArabic
                    ? 'تدير أكثر من 100 وحدة أو لديك سؤال عن الفوترة؟'
                    : 'Managing 100+ units or have a billing question?'}
                </p>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  {isArabic
                    ? 'تواصل مع فريق إيرادي مباشرة لمساعدتك في اختيار الباقة الأنسب لمحفظتك.'
                    : 'Reach out directly and we will help tailor the right plan for your portfolio.'}
                </p>
              </div>
              <Button
                render={<Link href="/contact?topic=BILLING_SUPPORT" />}
                nativeButton={false}
                variant="outline"
                size="sm"
                className="shrink-0 gap-1.5"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isArabic ? 'تواصل معنا' : 'Contact Us'}</span>
              </Button>
            </div>
          </MotionReveal>
        </div>
      </section>
    </>
  );
}
