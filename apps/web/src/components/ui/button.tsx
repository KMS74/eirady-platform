'use client';

import * as React from 'react';
import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-150 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring/25 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-brand text-brand-foreground shadow-brand-glow hover:bg-brand/92',
        destructive:
          'bg-destructive text-destructive-foreground shadow-[0_4px_14px_-4px_hsl(var(--destructive)/0.38)] hover:bg-destructive/90',
        outline:
          'glass-input text-foreground hover:border-brand/50 hover:bg-muted/60 hover:text-foreground dark:hover:bg-white/[0.06]',
        secondary:
          'bg-secondary text-secondary-foreground border border-border/60 hover:bg-secondary/80',
        ghost:
          'hover:bg-muted/80 hover:text-foreground dark:hover:bg-white/[0.06]',
        glass:
          'glass-panel text-foreground hover:border-brand/50 hover:bg-card',
        link: 'text-brand underline-offset-4 hover:underline active:scale-100',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-11 rounded-xl px-6',
        icon: 'h-9 w-9 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends ButtonPrimitive.Props,
    VariantProps<typeof buttonVariants> {}

function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
