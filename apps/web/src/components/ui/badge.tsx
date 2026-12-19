import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium leading-snug transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        brand:
          'border-brand/25 bg-brand/10 text-brand dark:border-emerald-500/30 dark:bg-emerald-500/12 dark:text-emerald-300',
        positive:
          'border-emerald-500/25 bg-emerald-500/10 text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-500/12 dark:text-emerald-300',
        warning:
          'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-400/25 dark:bg-amber-500/12 dark:text-amber-300',
        destructive:
          'border-red-500/25 bg-red-500/10 text-red-800 dark:border-red-400/25 dark:bg-red-500/12 dark:text-red-300',
        neutral:
          'border-border/80 bg-muted/70 text-muted-foreground dark:bg-white/[0.05]',
        outline:
          'border-border/80 bg-transparent text-foreground',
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
