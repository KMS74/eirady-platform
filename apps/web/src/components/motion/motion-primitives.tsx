'use client';

import * as React from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from 'motion/react';
import { cn } from '@/lib/utils';

/**
 * Energetic yet architectural ease curve tuned for Eirady's fintech aesthetic.
 */
export const EIRADY_EASE = [0.22, 1, 0.36, 1] as const;

export const EIRADY_SPRING = {
  type: 'spring',
  stiffness: 440,
  damping: 30,
  mass: 0.75,
} as const;

export const EIRADY_BOUNCE_SPRING = {
  type: 'spring',
  stiffness: 380,
  damping: 22,
  mass: 0.7,
} as const;

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.14,
} as const;

export interface MotionRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  y?: number;
  x?: number;
  scale?: number;
  /** Render immediately on mount instead of waiting for scroll viewport entry. */
  immediate?: boolean;
}

/**
 * GPU-composited scroll-triggered entrance wrapper with subtle scale + directional motion.
 * Safe to compose inside Next.js 16 `'use cache'` Server Components and print layouts.
 */
export function MotionReveal({
  children,
  className,
  delay = 0,
  duration = 0.54,
  y = 22,
  x = 0,
  scale = 0.98,
  immediate = false,
}: MotionRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y, x, scale }}
      {...(immediate
        ? { animate: { opacity: 1, y: 0, x: 0, scale: 1 } }
        : {
            whileInView: { opacity: 1, y: 0, x: 0, scale: 1 },
            viewport: VIEWPORT_ONCE,
          })}
      transition={{
        duration,
        delay,
        ease: EIRADY_EASE,
      }}
      className={cn('print:!transform-none print:!opacity-100', className)}
    >
      {children}
    </motion.div>
  );
}

const staggerContainerVariants: Variants = {
  hidden: {},
  visible: (stagger: number = 0.085) => ({
    transition: {
      staggerChildren: stagger,
      delayChildren: 0.04,
    },
  }),
};

const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.965 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.52,
      ease: EIRADY_EASE,
    },
  },
};

export interface MotionStaggerProps {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  immediate?: boolean;
}

/**
 * Coordinated staggered container for cards, grids, and lists.
 */
export function MotionStagger({
  children,
  className,
  stagger = 0.085,
  immediate = false,
}: MotionStaggerProps) {
  return (
    <motion.div
      variants={staggerContainerVariants}
      custom={stagger}
      initial="hidden"
      {...(immediate
        ? { animate: 'visible' }
        : { whileInView: 'visible', viewport: VIEWPORT_ONCE })}
      className={cn('print:!opacity-100', className)}
    >
      {children}
    </motion.div>
  );
}

export interface MotionStaggerItemProps {
  children: React.ReactNode;
  className?: string;
}

export function MotionStaggerItem({
  children,
  className,
}: MotionStaggerItemProps) {
  return (
    <motion.div
      variants={staggerItemVariants}
      className={cn('print:!transform-none print:!opacity-100', className)}
    >
      {children}
    </motion.div>
  );
}

export interface MotionCardProps {
  children: React.ReactNode;
  className?: string;
  /** Whether to lift subtly and show a pointer-tracking emerald spotlight on hover. */
  interactive?: boolean;
  /** Disable pointer spotlight overlay while keeping spring hover lift. */
  spotlight?: boolean;
}

/**
 * Stagger-aware interactive card wrapper with spring hover lift and cursor-tracking emerald spotlight.
 */
export function MotionCard({
  children,
  className,
  interactive = true,
  spotlight = true,
}: MotionCardProps) {
  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);
  const [hovered, setHovered] = React.useState(false);

  const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${mouseX}px ${mouseY}px, rgba(16, 185, 129, 0.12), transparent 72%)`;

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || !spotlight) return;
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set(event.clientX - rect.left);
    mouseY.set(event.clientY - rect.top);
  };

  return (
    <motion.div
      variants={staggerItemVariants}
      whileHover={interactive ? { y: -5, scale: 1.012 } : undefined}
      whileTap={interactive ? { scale: 0.992 } : undefined}
      transition={EIRADY_SPRING}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        'group/mcard relative h-full rounded-2xl will-change-transform print:!transform-none print:!opacity-100',
        className,
      )}
    >
      {children}
      {interactive && spotlight ? (
        <motion.div
          aria-hidden="true"
          style={{ background: spotlightBg }}
          animate={{ opacity: hovered ? 1 : 0 }}
          transition={{ duration: 0.25 }}
          className="pointer-events-none absolute inset-0 rounded-2xl print:hidden"
        />
      ) : null}
    </motion.div>
  );
}

export interface MotionCounterProps {
  /** Text value that may contain a number with prefix/suffix (e.g. "100%", "6", "14 يوم", "50+"). */
  value: string;
  className?: string;
}

/**
 * Counts up numeric stat strings smoothly when entering the viewport.
 * Falls back cleanly to static rendering if no numeric token is found.
 */
export function MotionCounter({ value, className }: MotionCounterProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const match = value.match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);

  const [display, setDisplay] = React.useState(value);

  React.useEffect(() => {
    if (!isInView || !match) return;
    const [, prefix = '', rawNum = '', suffix = ''] = match;
    const hasComma = rawNum.includes(',');
    const target = Number.parseFloat(rawNum.replace(/,/g, ''));
    if (!Number.isFinite(target)) return;

    const decimals = rawNum.includes('.') ? (rawNum.split('.')[1]?.length ?? 0) : 0;

    const controls = animate(0, target, {
      duration: 1.05,
      ease: EIRADY_EASE,
      onUpdate: (latest) => {
        const formatted = hasComma
          ? new Intl.NumberFormat('en-US', {
              maximumFractionDigits: decimals,
              minimumFractionDigits: decimals,
            }).format(latest)
          : decimals > 0
            ? latest.toFixed(decimals)
            : String(Math.round(latest));
        setDisplay(`${prefix}${formatted}${suffix}`);
      },
    });

    return () => controls.stop();
  }, [isInView, value]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}

export interface AmbientParallaxOrbProps {
  className?: string;
  /** Vertical parallax distance in px across scroll. */
  offset?: number;
}

/**
 * Scroll-linked ambient parallax glow orb for subtle depth behind hero & headers.
 */
export function AmbientParallaxOrb({
  className,
  offset = 64,
}: AmbientParallaxOrbProps) {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 900], [0, offset]);
  const smoothY = useSpring(y, { stiffness: 120, damping: 26 });

  return (
    <motion.div
      aria-hidden="true"
      style={{ y: smoothY }}
      animate={{
        scale: [1, 1.08, 1],
        opacity: [0.65, 0.92, 0.65],
      }}
      transition={{
        duration: 7.5,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      className={cn(
        'pointer-events-none absolute rounded-full blur-3xl will-change-transform print:hidden',
        className,
      )}
    />
  );
}

/**
 * Hairline emerald scroll progress bar pinned to the top of marketing pages.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-linear-to-r from-emerald-500 via-teal-400 to-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.55)] rtl:origin-right print:hidden"
    />
  );
}

export interface AnimatedValueProps {
  valueKey: string | number;
  children: React.ReactNode;
  className?: string;
}

/**
 * Snappy spring vertical roll for toggled values (e.g. Monthly <-> Annual pricing).
 */
export function AnimatedValue({
  valueKey,
  children,
  className,
}: AnimatedValueProps) {
  return (
    <span className={cn('relative inline-flex overflow-hidden', className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={valueKey}
          initial={{ opacity: 0, y: 16, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16, scale: 0.92 }}
          transition={EIRADY_SPRING}
          className="inline-block"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
