import * as React from 'react';
import {
  AmbientParallaxOrb,
  MotionReveal,
  ScrollProgressBar,
} from '@/components/motion/motion-primitives';
import { cn } from '@/lib/utils';

export interface PublicPageHeaderProps {
  title: string;
  subtitle: string;
  meta?: string;
  children?: React.ReactNode;
  className?: string;
}

/**
 * Unified architectural header for Eirady public & static pages
 * (/pricing, /about, /faq, /contact, /terms, /privacy, /refund-policy).
 */
export function PublicPageHeader({
  title,
  subtitle,
  meta,
  children,
  className,
}: PublicPageHeaderProps) {
  return (
    <>
      <ScrollProgressBar />
      <section
        className={cn(
          'relative overflow-hidden border-b border-border/80 bg-card/55 py-12 sm:py-16',
          className,
        )}
      >
        {/* Subtle Nile Spruce architectural hairline grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--foreground)/0.035)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--foreground)/0.035)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_75%_80%_at_50%_0%,#000_35%,transparent_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-brand/40 to-transparent"
        />
        <AmbientParallaxOrb
          offset={36}
          className="-top-20 end-[10%] h-56 w-56 bg-emerald-400/12 dark:bg-emerald-500/14"
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-3.5">
            {meta ? (
              <MotionReveal immediate y={10} duration={0.42}>
                <p className="text-xs font-semibold text-brand">{meta}</p>
              </MotionReveal>
            ) : null}
            <MotionReveal immediate delay={0.06} y={14} duration={0.5}>
              <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem]">
                {title}
              </h1>
            </MotionReveal>
            <MotionReveal immediate delay={0.12} y={12} duration={0.48}>
              <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                {subtitle}
              </p>
            </MotionReveal>
            {children ? (
              <MotionReveal immediate delay={0.18} y={10} duration={0.45}>
                <div className="pt-2">{children}</div>
              </MotionReveal>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
