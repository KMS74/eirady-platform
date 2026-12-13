import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-1 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-b from-brand to-primary text-brand-foreground shadow-brand-glow hover:brightness-105',
        destructive:
          'bg-destructive text-destructive-foreground shadow-[0_6px_18px_-4px_hsl(var(--destructive)/0.38),inset_0_1px_0_0_rgba(255,255,255,0.2)] hover:bg-destructive/90',
        outline:
          'glass-input text-foreground hover:border-brand/40 hover:bg-white/90 hover:text-foreground dark:hover:bg-white/[0.09]',
        secondary:
          'glass-subtle text-secondary-foreground hover:border-brand/30 hover:bg-secondary/85',
        ghost:
          'hover:bg-brand/[0.08] hover:text-foreground dark:hover:bg-emerald-400/10',
        glass:
          'glass-panel text-foreground hover:border-brand/40 hover:brightness-105',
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
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
