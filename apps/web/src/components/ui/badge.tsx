import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium leading-snug backdrop-blur-sm transition-colors shadow-[inset_0_1px_0_0_rgba(255,255,255,0.45)] dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        brand:
          'border-brand/30 bg-brand/10 text-brand dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300',
        positive:
          'border-emerald-500/30 bg-emerald-500/12 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300',
        warning:
          'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300',
        destructive:
          'border-red-500/30 bg-red-500/12 text-red-800 dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-300',
        neutral:
          'border-border/80 bg-white/55 text-muted-foreground dark:bg-white/[0.05]',
        outline:
          'border-border/80 bg-white/40 text-foreground dark:bg-white/[0.03]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
