'use client';

import type { SupportedLocale } from '@pms/shared';
import {
  CalendarCheck2,
  CheckCircle2,
  Lock,
  MessageCircle,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale } from 'next-intl';
import {
  EIRADY_EASE,
  MotionCard,
  MotionReveal,
  MotionStagger,
} from '@/components/motion/motion-primitives';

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

function StepSceneShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-48 overflow-hidden rounded-xl border border-emerald-400/20 bg-linear-to-b from-[#0E2721] via-[#091A16] to-[#06120F] p-4 ring-1 ring-inset ring-white/[0.06]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-emerald-300/50 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(167,243,208,0.12)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_90%_85%_at_50%_50%,#000_30%,transparent_100%)]"
      />
      <div className="relative z-10 flex h-full w-full flex-col justify-between">
        {children}
      </div>
    </div>
  );
}

function StepOneVisual({ isAr }: { isAr: boolean }) {
  const months = isAr
    ? ['يناير', 'فبراير', 'مارس', 'أبريل']
    : ['Jan', 'Feb', 'Mar', 'Apr'];

  return (
    <StepSceneShell>
      <div className="flex items-center justify-between gap-3">
        {/* Mini Isometric Building */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-950/70 shadow-md">
            <svg viewBox="0 0 44 44" className="h-9 w-9" fill="none" aria-hidden="true">
              <path d="M 6 16 L 22 6 L 38 16" stroke="#F8FAFC" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="10" y="16" width="24" height="22" rx="3" fill="#0D2F27" stroke="#34D399" strokeOpacity="0.6" strokeWidth="1.2" />
              <rect x="14" y="20" width="6" height="5" rx="1.2" fill="#10B981" />
              <rect x="24" y="20" width="6" height="5" rx="1.2" fill="#34D399" />
              <rect x="14" y="28" width="6" height="5" rx="1.2" fill="#10B981" />
              <rect x="24" y="28" width="6" height="5" rx="1.2" fill="#F59E0B" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="font-display text-xs font-bold text-white">
              {isAr ? 'عمارة النيل • 12 وحدة' : 'Nile Building • 12 Units'}
            </p>
            <p className="text-[10.5px] text-emerald-200/75">
              {isAr ? 'عقد سنوي نشط' : 'Active Annual Lease'}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
          <CalendarCheck2 className="h-3 w-3" />
          <span>{isAr ? 'تلقائي' : 'Auto'}</span>
        </span>
      </div>

      {/* Animated Flowing Connector */}
      <svg viewBox="0 0 260 18" className="h-4 w-full" fill="none" aria-hidden="true">
        <line x1="8" y1="9" x2="252" y2="9" stroke="#34D399" strokeOpacity="0.2" strokeWidth="1.5" />
        <motion.line
          x1="8"
          y1="9"
          x2="252"
          y2="9"
          stroke="#34D399"
          strokeWidth="2"
          strokeDasharray="6 6"
          strokeLinecap="round"
          animate={{ strokeDashoffset: [0, -24] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
        />
      </svg>

      {/* Auto-generated Monthly Schedule Pills */}
      <div className="grid grid-cols-4 gap-1.5">
        {months.map((m, idx) => (
          <motion.div
            key={m}
            whileHover={{ y: -2 }}
            className={
              idx < 3
                ? 'rounded-lg border border-emerald-400/30 bg-emerald-500/12 px-2 py-1.5 text-center'
                : 'rounded-lg border border-amber-400/35 bg-amber-500/15 px-2 py-1.5 text-center'
            }
          >
            <p className="text-[10px] font-bold text-white">{m}</p>
            <p
              className={
                idx < 3
                  ? 'mt-0.5 text-[9.5px] font-semibold text-emerald-300'
                  : 'mt-0.5 text-[9.5px] font-semibold text-amber-300'
              }
            >
              {idx < 3
                ? isAr
                  ? '✓ مسدد'
                  : '✓ Paid'
                : isAr
                  ? 'مستحق'
                  : 'Due'}
            </p>
          </motion.div>
        ))}
      </div>
    </StepSceneShell>
  );
}

function StepTwoVisual({ isAr }: { isAr: boolean }) {
  return (
    <StepSceneShell>
      {/* Incoming Payment Strip */}
      <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.05] px-3 py-2 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
            <Wallet className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-[10px] text-emerald-200/75">
              {isAr ? 'دفعة واردة (إنستاباي)' : 'Incoming Payment'}
            </p>
            <p className="font-mono text-xs font-bold text-white tabular-nums">
              {isAr ? '16,000 ج.م' : '16,000 EGP'}
            </p>
          </div>
        </div>
        <span className="rounded-md bg-emerald-400/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
          FIFO
        </span>
      </div>

      {/* Split Into 2 Isolated Buckets */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/60 p-2.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-semibold text-emerald-200">
              {isAr ? 'إيراد الإيجار' : 'Rent Cleared'}
            </span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <p className="mt-1 font-mono text-xs font-bold text-white tabular-nums">
            {isAr ? '16,000 ج.م' : '16,000 EGP'}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <motion.div
              initial={{ width: '35%' }}
              whileInView={{ width: '100%' }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, ease: EIRADY_EASE }}
              className="h-full rounded-full bg-emerald-400"
            />
          </div>
        </div>

        <div className="rounded-xl border border-amber-400/40 bg-amber-950/30 p-2.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-semibold text-amber-200">
              {isAr ? 'خزنة التأمين' : 'Deposit Vault'}
            </span>
            <Lock className="h-3.5 w-3.5 text-amber-300" />
          </div>
          <p className="mt-1 font-mono text-xs font-bold text-white tabular-nums">
            {isAr ? '12,000 ج.م' : '12,000 EGP'}
          </p>
          <p className="mt-1.5 text-[9.5px] font-semibold text-amber-300">
            {isAr ? 'معزول عن الأرباح' : 'Off profit ledger'}
          </p>
        </div>
      </div>
    </StepSceneShell>
  );
}

function StepThreeVisual({ isAr }: { isAr: boolean }) {
  return (
    <StepSceneShell>
      {/* Top KPI + Sparkline */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold text-emerald-200/80">
            {isAr ? 'صافي الربح الفعلي' : 'Real Net Profit'}
          </p>
          <p className="font-mono text-lg font-bold text-emerald-300 tabular-nums">
            {isAr ? '+18,550 ج.م' : '+18,550 EGP'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-1 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">
          <TrendingUp className="h-3 w-3" />
          <span>+92%</span>
        </span>
      </div>

      {/* Gradient Area Trend Curve */}
      <svg viewBox="0 0 240 48" className="h-12 w-full overflow-visible" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="step3-area" x1="0" y1="0" x2="0" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M 4 40 C 44 34, 72 36, 114 24 C 156 12, 194 16, 234 5 L 234 48 L 4 48 Z"
          fill="url(#step3-area)"
        />
        <motion.path
          d="M 4 40 C 44 34, 72 36, 114 24 C 156 12, 194 16, 234 5"
          stroke="#34D399"
          strokeWidth="2.4"
          strokeLinecap="round"
          initial={{ pathLength: 0.25 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1, ease: EIRADY_EASE }}
        />
        <circle cx="234" cy="5" r="3.5" fill="#6EE7B7" />
      </svg>

      {/* Instant Receipt & Excel Strip */}
      <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-400/25 bg-emerald-500/12 px-2.5 py-1.5 text-[10.5px] font-semibold text-emerald-200">
        <span className="inline-flex items-center gap-1.5 truncate">
          <MessageCircle className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
          <span className="truncate">
            {isAr ? 'إيصال PDF وواتساب جاهز' : 'PDF & WhatsApp receipt ready'}
          </span>
        </span>
        <span className="shrink-0 font-mono text-[10px] text-emerald-300">
          ✓
        </span>
      </div>
    </StepSceneShell>
  );
}

export function OperationalLifecycleDiagram() {
  const locale = useLocale() as SupportedLocale;
  const isAr = locale === 'ar';
  const copy = COPY[locale];

  const illustrations = [
    <StepOneVisual key="step-1" isAr={isAr} />,
    <StepTwoVisual key="step-2" isAr={isAr} />,
    <StepThreeVisual key="step-3" isAr={isAr} />,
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
                <div className="transition-transform duration-300 ease-out group-hover/mcard:scale-[1.015]">
                  {illustrations[idx]}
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
