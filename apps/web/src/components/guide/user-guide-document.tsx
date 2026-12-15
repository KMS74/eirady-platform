'use client';

import type { SupportedLocale } from '@pms/shared';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Download,
  HelpCircle,
  Languages,
  Lightbulb,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import { Button } from '@/components/ui/button';
import { USER_GUIDE_CONTENT } from '@/lib/content/user-guide-content';
import { cn } from '@/lib/utils';

export interface UserGuideDocumentProps {
  guideLocale: SupportedLocale;
  isAuthenticated: boolean;
}

const STATUS_TONE_CLASSES: Record<
  'emerald' | 'amber' | 'crimson' | 'neutral',
  string
> = {
  emerald:
    'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 print:bg-emerald-50 print:text-emerald-800',
  amber:
    'bg-amber-500/15 text-amber-900 dark:text-amber-300 print:bg-amber-50 print:text-amber-900',
  crimson:
    'bg-red-500/15 text-red-800 dark:text-red-300 print:bg-red-50 print:text-red-800',
  neutral:
    'bg-muted text-foreground print:bg-slate-100 print:text-slate-800',
};

export function UserGuideDocument({
  guideLocale,
  isAuthenticated,
}: UserGuideDocumentProps) {
  const isArabic = guideLocale === 'ar';
  const dir = isArabic ? 'rtl' : 'ltr';
  const content = USER_GUIDE_CONTENT[guideLocale];
  const BackIcon = isArabic ? ArrowRight : ArrowLeft;
  const FlowIcon = isArabic ? ArrowLeft : ArrowRight;

  return (
    <div
      lang={guideLocale}
      dir={dir}
      className="min-h-dvh bg-background font-sans text-foreground print:bg-white print:text-slate-900"
      style={{
        fontFamily: isArabic
          ? 'var(--font-alexandria), var(--font-jakarta), system-ui, sans-serif'
          : 'var(--font-jakarta), var(--font-alexandria), system-ui, sans-serif',
      }}
    >
      {/* Screen-Only Action Toolbar */}
      <header className="glass-bar sticky top-0 z-30 print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="gap-1.5">
              <Link href="/">
                <BackIcon className="h-4 w-4" />
                <span>{content.toolbar.backHome}</span>
              </Link>
            </Button>
            {isAuthenticated ? (
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
              >
                <Link href="/dashboard">{content.toolbar.openApp}</Link>
              </Button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href={content.toolbar.switchLangHref}>
                <Languages className="h-4 w-4 text-muted-foreground" />
                <span>{content.toolbar.switchLangLabel}</span>
              </Link>
            </Button>

            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <a href={content.toolbar.downloadPdfHref} download>
                <Download className="h-4 w-4 text-brand" />
                <span>{content.toolbar.downloadPdf}</span>
              </a>
            </Button>

            <Button
              type="button"
              size="sm"
              className="gap-1.5 bg-brand text-brand-foreground hover:bg-brand/90"
              onClick={() => window.print()}
            >
              <Printer className="h-4 w-4" />
              <span>{content.toolbar.printButton}</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Printable A4 Handbook Container */}
      <main className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 print:max-w-none print:space-y-6 print:px-0 print:py-0">
        {/* Cover Banner */}
        <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm print:rounded-xl print:border-slate-300 print:bg-white print:shadow-none">
          <div className="bg-[#0A1E1A] p-7 text-white sm:p-9 print:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <BrandLogoMark size="lg" />
                <div>
                  <p className="text-xs font-semibold text-emerald-300">
                    {content.cover.eyebrow}
                  </p>
                  <p className="text-[11px] text-emerald-100/70">
                    {content.cover.metaVersion}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 grid items-center gap-6 md:grid-cols-12">
              <div className="space-y-3 md:col-span-7">
                <h1
                  className={cn(
                    'font-display font-bold tracking-tight text-white',
                    isArabic
                      ? 'text-2xl leading-[1.4] sm:text-3xl print:text-2xl'
                      : 'text-2xl leading-[1.2] sm:text-3xl print:text-2xl',
                  )}
                >
                  {content.cover.title}
                </h1>
                <p className="text-xs leading-relaxed text-emerald-100/80 sm:text-sm print:text-xs">
                  {content.cover.subtitle}
                </p>
              </div>

              <div className="overflow-hidden rounded-xl border border-emerald-400/20 bg-[#0F2D27] md:col-span-5">
                <Image
                  src="/brand/guide-cover-illustration.jpg"
                  alt={content.cover.title}
                  width={960}
                  height={540}
                  priority
                  className="h-auto w-full object-cover"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-[11px] text-emerald-100/75">
              <span>{content.cover.metaAudience}</span>
              <span>•</span>
              <span>{content.cover.metaRegion}</span>
            </div>
          </div>

          {/* Table of Contents */}
          <div className="p-6 sm:p-8 print:p-5">
            <div className="flex items-center gap-2 text-sm font-bold text-foreground print:text-slate-900">
              <BookOpen className="h-4 w-4 text-brand" />
              <h2>{content.cover.tocTitle}</h2>
            </div>

            <ol className="mt-4 grid gap-2 sm:grid-cols-2 print:grid-cols-2 print:gap-1.5">
              {content.chapters.map((chapter) => (
                <li key={chapter.id}>
                  <a
                    href={`#${chapter.id}`}
                    className="flex items-center gap-2.5 rounded-lg border border-border/70 bg-muted/25 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-brand/40 hover:bg-brand-subtle/40 print:border-slate-200 print:bg-slate-50 print:py-1.5 print:text-[11px] print:text-slate-800"
                  >
                    <span className="font-display font-bold text-brand tabular-nums">
                      {chapter.number}
                    </span>
                    <span className="truncate">{chapter.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </article>

        {/* Visual Operational Flow Overview */}
        <section className="rounded-2xl border border-border bg-card p-6 print:break-inside-avoid print:rounded-xl print:border-slate-300 print:bg-white print:p-5">
          <h2 className="font-display text-base font-bold text-foreground print:text-sm print:text-slate-900">
            {content.workflowDiagramTitle}
          </h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-5 print:grid-cols-5 print:gap-2">
            {content.workflowDiagramSteps.map((node, idx) => (
              <div
                key={node.step}
                className="relative flex flex-col justify-between rounded-xl border border-border bg-muted/30 p-3 print:border-slate-200 print:bg-slate-50 print:p-2.5"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-brand font-display text-xs font-bold text-brand-foreground tabular-nums">
                  {node.step}
                </span>
                <div className="mt-2.5">
                  <p className="text-xs font-bold text-foreground print:text-[11px] print:text-slate-900">
                    {node.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground print:text-[10px] print:text-slate-600">
                    {node.note}
                  </p>
                </div>
                {idx < content.workflowDiagramSteps.length - 1 ? (
                  <FlowIcon
                    aria-hidden
                    className="pointer-events-none absolute top-4 -end-2.5 hidden h-4 w-4 text-brand sm:block print:block"
                  />
                ) : null}
              </div>
            ))}
          </div>
        </section>

        {/* 8 Practical Chapters */}
        <div className="space-y-6 print:space-y-5">
          {content.chapters.map((chapter) => (
            <section
              key={chapter.id}
              id={chapter.id}
              className="scroll-mt-20 rounded-2xl border border-border bg-card p-6 sm:p-7 print:break-inside-avoid print:rounded-xl print:border-slate-300 print:bg-white print:p-5"
            >
              <div className="flex items-start gap-3 border-b border-border/80 pb-4 print:border-slate-200 print:pb-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F2D27] font-display text-sm font-bold text-emerald-300 tabular-nums print:h-8 print:w-8 print:text-xs">
                  {chapter.number}
                </span>
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-bold text-foreground print:text-base print:text-slate-900">
                    {chapter.title}
                  </h2>
                  <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm print:text-xs print:text-slate-600">
                    {chapter.summary}
                  </p>
                </div>
              </div>

              <ol className="mt-4 space-y-3.5 print:mt-3 print:space-y-2.5">
                {chapter.steps.map((step, idx) => (
                  <li key={step.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-[11px] font-bold text-brand tabular-nums print:bg-emerald-50 print:text-emerald-800">
                      {idx + 1}
                    </span>
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-foreground print:text-xs print:text-slate-900">
                        {step.title}
                      </p>
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-[13px] print:text-[11px] print:text-slate-700">
                        {step.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              {/* Practical Tip Box */}
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-brand/25 bg-brand-subtle/45 px-4 py-3 text-xs leading-relaxed text-foreground print:mt-4 print:border-emerald-200 print:bg-emerald-50/70 print:px-3.5 print:py-2.5 print:text-[11px] print:text-slate-800">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-brand print:text-emerald-700" />
                <div>
                  <span className="font-bold">{chapter.tipTitle}: </span>
                  <span>{chapter.tipBody}</span>
                </div>
              </div>
            </section>
          ))}
        </div>

        {/* Quick Reference: Rent Schedule Statuses */}
        <section className="rounded-2xl border border-border bg-card p-6 sm:p-7 print:break-inside-avoid print:rounded-xl print:border-slate-300 print:bg-white print:p-5">
          <h2 className="font-display text-lg font-bold text-foreground print:text-base print:text-slate-900">
            {content.statusGlossaryTitle}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground print:text-[11px] print:text-slate-600">
            {content.statusGlossarySubtitle}
          </p>

          <div className="table-scrollbar mt-4 overflow-x-auto rounded-xl border border-border print:border-slate-200">
            <table className="w-full min-w-[540px] border-collapse text-start text-xs print:min-w-0">
              <thead>
                <tr className="border-b border-border bg-muted/50 print:border-slate-200 print:bg-slate-100">
                  <th className="px-3.5 py-2.5 text-start font-bold">
                    {content.statusColBadge}
                  </th>
                  <th className="px-3.5 py-2.5 text-start font-bold">
                    {content.statusColMeaning}
                  </th>
                  <th className="px-3.5 py-2.5 text-start font-bold">
                    {content.statusColAction}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/80 print:divide-slate-200">
                {content.statuses.map((row) => (
                  <tr key={row.badge} className="align-top">
                    <td className="px-3.5 py-2.5 whitespace-nowrap">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          STATUS_TONE_CLASSES[row.tone],
                        )}
                      >
                        {row.badge}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 leading-relaxed text-foreground print:text-slate-800">
                      {row.meaning}
                    </td>
                    <td className="px-3.5 py-2.5 leading-relaxed text-muted-foreground print:text-slate-600">
                      {row.action}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Core Financial Formulas Reference */}
        <section className="rounded-2xl border border-border bg-card p-6 sm:p-7 print:break-inside-avoid print:rounded-xl print:border-slate-300 print:bg-white print:p-5">
          <h2 className="font-display text-lg font-bold text-foreground print:text-base print:text-slate-900">
            {content.formulasTitle}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground print:text-[11px] print:text-slate-600">
            {content.formulasSubtitle}
          </p>

          <div className="table-scrollbar mt-4 overflow-x-auto rounded-xl border border-border print:border-slate-200">
            <table className="w-full min-w-[540px] border-collapse text-start text-xs print:min-w-0">
              <thead>
                <tr className="border-b border-border bg-muted/50 print:border-slate-200 print:bg-slate-100">
                  <th className="px-3.5 py-2.5 text-start font-bold">
                    {content.formulaColMetric}
                  </th>
                  <th className="px-3.5 py-2.5 text-start font-bold">
                    {content.formulaColFormula}
                  </th>
                  <th className="px-3.5 py-2.5 text-start font-bold">
                    {content.formulaColNote}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/80 print:divide-slate-200">
                {content.formulas.map((row) => (
                  <tr key={row.metric} className="align-top">
                    <td className="px-3.5 py-2.5 font-semibold text-foreground print:text-slate-900">
                      {row.metric}
                    </td>
                    <td className="px-3.5 py-2.5 leading-relaxed text-foreground print:text-slate-800">
                      {row.formula}
                    </td>
                    <td className="px-3.5 py-2.5 text-muted-foreground print:text-slate-600">
                      {row.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ */}
        <section className="rounded-2xl border border-border bg-card p-6 sm:p-7 print:break-inside-avoid print:rounded-xl print:border-slate-300 print:bg-white print:p-5">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-brand" />
            <h2 className="font-display text-lg font-bold text-foreground print:text-base print:text-slate-900">
              {content.faqTitle}
            </h2>
          </div>

          <div className="mt-4 divide-y divide-border/80 print:divide-slate-200">
            {content.faqs.map((item) => (
              <div key={item.q} className="py-3.5 first:pt-0 last:pb-0">
                <p className="text-sm font-bold text-foreground print:text-xs print:text-slate-900">
                  {item.q}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground print:text-[11px] print:text-slate-700">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Formal Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-5 py-3.5 text-[11px] text-muted-foreground print:border-slate-200 print:bg-slate-50 print:text-slate-600">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand" />
            <span>{content.footerNote}</span>
          </div>
          <span className="font-mono" dir="ltr">
            eirady.eg
          </span>
        </footer>
      </main>
    </div>
  );
}
