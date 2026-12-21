'use client';

import type { SupportedLocale } from '@pms/shared';
import { CheckCircle2 } from 'lucide-react';
import { useLocale } from 'next-intl';
import {
  MotionCard,
  MotionReveal,
  MotionStagger,
} from '@/components/motion/motion-primitives';
import {
  StepBuildingLeaseIllustration,
  StepProfitReceiptIllustration,
  StepSmartCollectionIllustration,
} from './eirady-illustrations';

interface HowItWorksStep {
  num: string;
  title: string;
  description: string;
}

interface HowItWorksCopy {
  title: string;
  subtitle: string;
  steps: readonly [HowItWorksStep, HowItWorksStep, HowItWorksStep];
  highlights: readonly string[];
}

const COPY: Record<SupportedLocale, HowItWorksCopy> = {
  ar: {
    title: 'كيف يعمل إيرادي في 3 خطوات بسيطة',
    subtitle:
      'بدلاً من جداول Excel ومحادثات واتساب المتفرقة، يربط إيرادي وحداتك وعقودك وتحصيلك في دورة مالية واحدة واضحة.',
    steps: [
      {
        num: '01',
        title: 'سجّل عقاراتك وعقودك مرة واحدة',
        description:
          'أضف الوحدات والأدوار وسجّل العقد — فيقوم النظام بتوليد جدول الأقساط الشهرية وتنبيهات الاستحقاق تلقائياً.',
      },
      {
        num: '02',
        title: 'حصّل الإيجار بذكاء وافصل التأمين',
        description:
          'سجّل أي دفعة (كاملة أو جزئية) ليوزّعها إيرادي على الأقدم أولاً، مع إبقاء مبلغ التأمين في خزنة منفصلة تماماً.',
      },
      {
        num: '03',
        title: 'تابع صافي الربح وشارك الإيصال',
        description:
          'أضف مصروفات الصيانة لتعرف صافي ربح كل عقار بدقة، وأرسل إيصال السداد عبر واتساب أو صدّر تقارير Excel.',
      },
    ],
    highlights: [
      'متأخرات وتنبيهات تُحدّث تلقائياً بدون مراجعة يدوية',
      'التأمين لا يختلط أبداً مع إيراد الإيجار الشهري',
      'إيصالات PDF وتقارير محاسبية جاهزة بضغطة واحدة',
    ],
  },
  en: {
    title: 'How Eirady works in 3 clear steps',
    subtitle:
      'Replace fragile spreadsheets and scattered WhatsApp receipts with one connected property & cash-flow workflow.',
    steps: [
      {
        num: '01',
        title: 'Add properties, units & leases once',
        description:
          'Set up your buildings, floors, and lease terms — Eirady generates every monthly rent schedule automatically.',
      },
      {
        num: '02',
        title: 'Collect rent smartly & isolate deposits',
        description:
          'Record full or partial payments to auto-clear oldest arrears first, while security deposits remain in their own vault.',
      },
      {
        num: '03',
        title: 'See real net profit & share receipts',
        description:
          'Log maintenance expenses to see true net cash flow per property, share WhatsApp receipts, or export Excel reports.',
      },
    ],
    highlights: [
      'Arrears & schedules update automatically every morning',
      'Security deposits never distort your monthly rent profit',
      'Printable PDF receipts & Excel exports in one click',
    ],
  },
};

export function OperationalLifecycleDiagram() {
  const locale = useLocale() as SupportedLocale;
  const copy = COPY[locale];

  const illustrations = [
    <StepBuildingLeaseIllustration key="step-1" />,
    <StepSmartCollectionIllustration key="step-2" />,
    <StepProfitReceiptIllustration key="step-3" />,
  ] as const;

  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-b border-border/80 bg-card/35 py-16 sm:py-22"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <MotionReveal className="mx-auto max-w-2xl space-y-2.5 text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {copy.title}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {copy.subtitle}
          </p>
        </MotionReveal>

        {/* 3 Clean Illustrated Step Cards */}
        <MotionStagger
          stagger={0.1}
          className="mt-10 grid gap-6 lg:grid-cols-3"
        >
          {copy.steps.map((step, idx) => (
            <MotionCard key={step.num}>
              <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border/85 bg-card p-4 shadow-xs transition-colors hover:border-brand/40 sm:p-5">
                <div className="overflow-hidden rounded-xl">
                  <div className="transition-transform duration-300 ease-out group-hover/mcard:scale-[1.03]">
                    {illustrations[idx]}
                  </div>
                </div>

                <div className="mt-5 flex flex-1 flex-col space-y-2 px-1">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-6 min-w-7 items-center justify-center rounded-md bg-brand/12 px-1.5 font-mono text-xs font-bold text-brand tabular-nums dark:bg-emerald-500/15 dark:text-emerald-300">
                      {step.num}
                    </span>
                    <h3 className="font-display text-base font-bold text-foreground">
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </article>
            </MotionCard>
          ))}
        </MotionStagger>

        {/* Concise Why-Switch Highlights Strip */}
        <MotionReveal
          delay={0.15}
          className="mt-8 grid gap-3 rounded-2xl border border-border/80 bg-background/85 px-5 py-4 sm:grid-cols-3 sm:gap-6"
        >
          {copy.highlights.map((item) => (
            <div
              key={item}
              className="flex items-center gap-2.5 text-xs font-medium text-foreground sm:text-sm"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-brand"
                aria-hidden="true"
              />
              <span>{item}</span>
            </div>
          ))}
        </MotionReveal>
      </div>
    </section>
  );
}
