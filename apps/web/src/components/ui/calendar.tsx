'use client';

import * as React from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker, type DayPickerProps } from 'react-day-picker';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type CalendarProps = DayPickerProps;

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = 'dropdown',
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      captionLayout={captionLayout}
      className={cn('p-3', className)}
      classNames={{
        root: 'w-fit select-none',
        months: 'relative flex flex-col gap-3 sm:flex-row',
        month: 'flex flex-col gap-3',
        month_caption:
          'relative flex h-9 items-center justify-center px-9 text-sm font-semibold text-foreground',
        caption_label: cn(
          'inline-flex items-center gap-1 text-sm font-semibold text-foreground',
          captionLayout === 'dropdown' && 'hidden',
        ),
        dropdowns: 'inline-flex items-center gap-1.5',
        dropdown_root:
          'relative inline-flex items-center rounded-md border border-input bg-card text-xs font-medium text-foreground shadow-sm transition-colors hover:border-brand/50 focus-within:ring-2 focus-within:ring-ring',
        dropdown:
          'cursor-pointer appearance-none bg-transparent py-1.5 ps-2.5 pe-6 text-xs font-medium text-foreground outline-none [&>option]:bg-popover [&>option]:text-popover-foreground',
        months_dropdown: 'min-w-[88px] max-w-[115px]',
        years_dropdown: 'min-w-[68px] tabular-nums',
        nav: 'pointer-events-none absolute inset-x-0 top-0 z-10 flex h-9 items-center justify-between',
        button_previous: cn(
          buttonVariants({ variant: 'outline', size: 'icon' }),
          'pointer-events-auto h-8 w-8 rounded-md bg-card p-0 text-muted-foreground hover:border-brand/50 hover:text-foreground',
        ),
        button_next: cn(
          buttonVariants({ variant: 'outline', size: 'icon' }),
          'pointer-events-auto h-8 w-8 rounded-md bg-card p-0 text-muted-foreground hover:border-brand/50 hover:text-foreground',
        ),
        month_grid: 'w-full border-collapse',
        weekdays: 'flex',
        weekday:
          'w-9 py-1 text-center text-[11px] font-medium text-muted-foreground',
        weeks: 'mt-1 flex flex-col gap-0.5',
        week: 'flex w-full',
        day: 'relative h-9 w-9 p-0 text-center text-sm focus-within:relative focus-within:z-20',
        day_button: cn(
          buttonVariants({ variant: 'ghost' }),
          'h-9 w-9 rounded-lg p-0 text-xs font-normal tabular-nums text-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring',
        ),
        selected:
          '[&>button]:bg-brand [&>button]:font-semibold [&>button]:text-brand-foreground [&>button]:hover:bg-brand/90 [&>button]:hover:text-brand-foreground [&>button]:shadow-sm',
        today:
          '[&>button]:border [&>button]:border-brand/50 [&>button]:bg-brand-subtle/40 [&>button]:font-semibold [&>button]:text-brand',
        outside:
          '[&>button]:text-muted-foreground/45 [&>button]:hover:text-muted-foreground',
        disabled:
          '[&>button]:pointer-events-none [&>button]:opacity-35',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: iconClassName }) => {
          if (orientation === 'left') {
            return <ChevronLeft className={cn('h-4 w-4', iconClassName)} />;
          }
          if (orientation === 'right') {
            return <ChevronRight className={cn('h-4 w-4', iconClassName)} />;
          }
          return (
            <ChevronDown
              className={cn(
                'pointer-events-none absolute end-1.5 h-3.5 w-3.5 text-muted-foreground',
                iconClassName,
              )}
            />
          );
        },
      }}
      {...props}
    />
  );
}
Calendar.displayName = 'Calendar';

export { Calendar };
