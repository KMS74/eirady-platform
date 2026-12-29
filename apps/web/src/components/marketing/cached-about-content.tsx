import type { SupportedLocale } from '@eirady/shared';
import {
  Building2,
  CheckCircle2,
  Database,
  Globe2,
  History,
  Lock,
} from 'lucide-react';
import { cacheLife, cacheTag } from 'next/cache';
import { PublicPageHeader } from '@/components/marketing/public-page-header';
import {
  MotionCard,
  MotionCounter,
  MotionReveal,
  MotionStagger,
} from '@/components/motion/motion-primitives';
import {
  ABOUT_CONTENT,
  type AboutPrinciple,
} from '@/lib/content/about-content';

const PRINCIPLE_ICONS: Record<
  AboutPrinciple['id'],
  React.ComponentType<{ className?: string }>
> = {
  audit: History,
  deposits: Lock,
  ownership: Database,
  egypt: Globe2,
};

export async function CachedAboutContent({
  locale,
}: {
  locale: SupportedLocale;
}) {
  'use cache';
  cacheLife('days');
  cacheTag('about-content', `about-${locale}`);

  const copy = ABOUT_CONTENT[locale];

  return (
    <>
      <PublicPageHeader
        meta={copy.headerMeta}
        title={copy.title}
        subtitle={copy.subtitle}
      />

      {/* Story + Architectural Key Metrics */}
      <section className="border-b border-border/80 bg-background py-14 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <MotionReveal className="space-y-5 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {copy.storyTitle}
            </h2>
            <p className="font-display text-lg font-semibold leading-snug text-brand">
              {copy.storyLead}
            </p>
            <div className="space-y-4">
              {copy.storyParagraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="max-w-[65ch] text-sm leading-relaxed text-muted-foreground sm:text-base"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </MotionReveal>

          <MotionStagger
            stagger={0.08}
            className="grid gap-4 sm:grid-cols-2 lg:col-span-5"
          >
            {copy.stats.map((stat) => (
              <MotionCard key={stat.label}>
                <div className="flex h-full flex-col justify-between rounded-2xl border border-border/85 bg-card p-5 shadow-xs transition-colors hover:border-brand/40">
                  <p className="font-mono text-2xl font-bold text-brand tabular-nums sm:text-3xl">
                    <MotionCounter value={stat.value} />
                  </p>
                  <div className="mt-4 space-y-1">
                    <h3 className="font-display text-sm font-bold text-foreground">
                      {stat.label}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {stat.detail}
                    </p>
                  </div>
                </div>
              </MotionCard>
            ))}
          </MotionStagger>
        </div>
      </section>

      {/* Four Accounting Principles */}
      <section className="border-b border-border/80 bg-card/35 py-14 sm:py-20">
        <div className="mx-auto max-w-6xl space-y-9 px-4 sm:px-6 lg:px-8">
          <MotionReveal className="max-w-2xl space-y-2.5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {copy.principlesTitle}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {copy.principlesSubtitle}
            </p>
          </MotionReveal>

          <MotionStagger stagger={0.08} className="grid gap-5 md:grid-cols-2">
            {copy.principles.map((principle) => {
              const Icon = PRINCIPLE_ICONS[principle.id];
              return (
                <MotionCard key={principle.id}>
                  <article className="flex h-full flex-col justify-between rounded-2xl border border-border/85 bg-card p-6 shadow-xs transition-colors hover:border-brand/35 sm:p-7">
                    <div className="space-y-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-subtle text-brand">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="font-display text-base font-bold text-foreground sm:text-lg">
                        {principle.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {principle.description}
                      </p>
                    </div>

                    <p className="mt-5 inline-flex items-center gap-2 border-t border-border/70 pt-3.5 text-xs font-semibold text-brand">
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{principle.proof}</span>
                    </p>
                  </article>
                </MotionCard>
              );
            })}
          </MotionStagger>
        </div>
      </section>

      {/* Who We Serve */}
      <section className="border-b border-border/80 bg-background py-14 sm:py-20">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
          <MotionReveal className="max-w-2xl space-y-2.5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {copy.whoWeServeTitle}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {copy.whoWeServeSubtitle}
            </p>
          </MotionReveal>

          <MotionStagger stagger={0.09} className="grid gap-5 md:grid-cols-3">
            {copy.audiences.map((aud) => (
              <MotionCard key={aud.title}>
                <article className="h-full rounded-2xl border border-border/85 bg-card p-6 shadow-xs transition-colors hover:border-brand/35">
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-brand/10 px-2.5 py-1 font-mono text-xs font-semibold text-brand tabular-nums dark:bg-emerald-500/15 dark:text-emerald-300">
                    <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{aud.range}</span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-foreground">
                    {aud.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {aud.description}
                  </p>
                </article>
              </MotionCard>
            ))}
          </MotionStagger>
        </div>
      </section>
    </>
  );
}
