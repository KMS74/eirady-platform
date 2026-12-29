'use client';

import type { SupportedLocale } from '@eirady/shared';
import { ArrowLeft, ArrowRight, MessageSquare } from 'lucide-react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { MotionReveal } from '@/components/motion/motion-primitives';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { FAQ_CONTENT } from '@/lib/content/faq-content';

export function HomeFaqPreviewSection() {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const faqCopy = FAQ_CONTENT[locale];
  const featured = faqCopy.items.filter((item) => item.featuredOnHome);
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;

  return (
    <section className="border-b border-border/80 bg-card/35 py-14 sm:py-20">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <MotionReveal className="space-y-4 lg:col-span-4">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {isArabic ? 'أسئلة شائعة قبل البدء' : 'Common questions before you start'}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {isArabic
              ? 'إجابات مباشرة حول جداول الإيجار، الدفعات الجزئية، فصل التأمين، والتجربة المجانية.'
              : 'Straight answers on automatic schedules, partial payments, deposit isolation, and the free trial.'}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <Button
              render={<Link href="/faq" />}
              nativeButton={false}
              variant="outline"
              size="sm"
              className="gap-1.5"
            >
              <span>
                {isArabic
                  ? `كل الأسئلة (${faqCopy.items.length})`
                  : `Browse all ${faqCopy.items.length} FAQs`}
              </span>
              <DirectionalArrow className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>

            <Button
              render={<Link href="/contact" />}
              nativeButton={false}
              variant="ghost"
              size="sm"
              className="gap-1.5 text-brand hover:text-brand"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{faqCopy.contactCtaLabel}</span>
            </Button>
          </div>
        </MotionReveal>

        <MotionReveal delay={0.1} className="lg:col-span-8">
          <div className="glass-panel rounded-2xl px-5 py-2 sm:px-6">
            <Accordion defaultValue={[featured[0]?.id ?? '']}>
              {featured.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger className="font-display text-sm sm:text-base">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-xs sm:text-sm">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
