'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const InputGroup = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="input-group"
    role="group"
    className={cn(
      'glass-input group/input-group flex h-10 w-full items-stretch overflow-hidden rounded-lg transition-all',
      'hover:border-brand/40 focus-within:border-brand focus-within:outline-none focus-within:ring-2 focus-within:ring-brand/25',
      'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50',
      'has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:focus-within:ring-destructive/35',
      className,
    )}
    {...props}
  />
));
InputGroup.displayName = 'InputGroup';

const inputGroupAddonVariants = cva(
  'flex shrink-0 select-none items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground',
  {
    variants: {
      align: {
        'inline-start': 'border-e border-border/70 bg-muted/40 px-3 backdrop-blur-sm',
        'inline-end': 'border-s border-border/70 bg-muted/40 px-3 backdrop-blur-sm',
      },
    },
    defaultVariants: {
      align: 'inline-end',
    },
  },
);

export interface InputGroupAddonProps
  extends React.ComponentPropsWithoutRef<'div'>,
    VariantProps<typeof inputGroupAddonVariants> {}

const InputGroupAddon = React.forwardRef<HTMLDivElement, InputGroupAddonProps>(
  ({ className, align = 'inline-end', onClick, ...props }, ref) => (
    <div
      ref={ref}
      role="group"
      data-slot="input-group-addon"
      data-align={align}
      onClick={(e) => {
        onClick?.(e);
        if ((e.target as HTMLElement).closest('button')) return;
        e.currentTarget.parentElement?.querySelector('input')?.focus();
      }}
      className={cn(inputGroupAddonVariants({ align }), className)}
      {...props}
    />
  ),
);
InputGroupAddon.displayName = 'InputGroupAddon';

const InputGroupText = React.forwardRef<
  HTMLSpanElement,
  React.ComponentPropsWithoutRef<'span'>
>(({ className, ...props }, ref) => (
  <span
    ref={ref}
    className={cn(
      'inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-muted-foreground',
      className,
    )}
    {...props}
  />
));
InputGroupText.displayName = 'InputGroupText';

const InputGroupInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    data-slot="input-group-control"
    className={cn(
      'flex h-full min-w-0 flex-1 border-0 bg-transparent px-3 py-2 text-sm text-foreground shadow-none placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-0 disabled:cursor-not-allowed',
      type === 'number' &&
        '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
      className,
    )}
    {...props}
  />
));
InputGroupInput.displayName = 'InputGroupInput';

export { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText };
