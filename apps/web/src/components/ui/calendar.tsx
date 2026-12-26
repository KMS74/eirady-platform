'use client';

import * as React from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  DayPicker,
  type DayButtonProps,
  type DayPickerProps,
  type DropdownProps,
} from 'react-day-picker';
import { buttonVariants } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export type CalendarProps = DayPickerProps;

function CalendarDropdown({
  options = [],
  value,
  onChange,
  disabled,
  'aria-label': ariaLabel,
}: DropdownProps) {
  const stringValue =
    value !== undefined && value !== null ? String(value) : '';

  const items = React.useMemo(
    () =>
      Object.fromEntries(
        options.map((opt) => [String(opt.value), opt.label]),
      ),
    [options],
  );

  const handleValueChange = (nextValue: string | null) => {
    if (nextValue === null || !onChange) return;
    const syntheticEvent = {
      target: { value: nextValue },
      currentTarget: { value: nextValue },
    } as React.ChangeEvent<HTMLSelectElement>;
    onChange(syntheticEvent);
  };

  return (
    <Select
      items={items}
      value={stringValue || null}
      onValueChange={handleValueChange}
      disabled={disabled}
      modal={false}
    >
      <SelectTrigger
        aria-label={ariaLabel}
        className="h-8 w-auto min-w-[4.5rem] gap-1.5 rounded-lg border border-input bg-card px-2.5 py-1 text-xs font-semibold tabular-nums text-foreground shadow-xs hover:border-brand/50 hover:bg-muted/50 focus:border-brand focus:ring-2 focus:ring-brand/25"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        align="center"
        sideOffset={4}
        positionerClassName="z-[70]"
        listClassName="max-h-60"
        className="min-w-[6.5rem] bg-popover shadow-lg backdrop-blur-none"
      >
        <SelectGroup>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={String(option.value)}
              disabled={option.disabled}
              className="py-1.5 text-xs tabular-nums"
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  ...props
}: DayButtonProps) {
  const ref = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (modifiers.focused) {
      ref.current?.focus();
    }
  }, [modifiers.focused]);

  const isSelected = Boolean(modifiers.selected);
  const isRangeStart = Boolean(modifiers.range_start);
  const isRangeEnd = Boolean(modifiers.range_end);
  const isRangeMiddle = Boolean(modifiers.range_middle);
  const isSelectedSingle =
    isSelected && !isRangeStart && !isRangeEnd && !isRangeMiddle;
  const isToday = Boolean(modifiers.today);
  const isOutside = Boolean(modifiers.outside);
  const isDisabled = Boolean(modifiers.disabled);

  return (
    <button
      ref={ref}
      type="button"
      data-day={day.date.toISOString().slice(0, 10)}
      data-selected-single={isSelectedSingle || undefined}
      data-range-start={isRangeStart || undefined}
      data-range-end={isRangeEnd || undefined}
      data-range-middle={isRangeMiddle || undefined}
      data-today={isToday || undefined}
      className={cn(
        'inline-flex size-9 items-center justify-center rounded-lg text-xs font-normal tabular-nums transition-colors',
        'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-popover',
        // Default unselected day
        !isSelected &&
          !isToday &&
          !isOutside &&
          'text-foreground hover:bg-muted hover:text-foreground',
        // Outside month day (muted)
        isOutside &&
          !isSelected &&
          'text-muted-foreground/45 hover:bg-muted/60 hover:text-muted-foreground',
        // Today when NOT selected
        isToday &&
          !isSelected &&
          'bg-brand-subtle/75 font-semibold text-brand ring-1 ring-inset ring-brand/45 hover:bg-brand-subtle',
        // Selected single or range endpoint (always takes visual precedence over today/outside)
        (isSelectedSingle || isRangeStart || isRangeEnd) &&
          'bg-brand font-semibold text-brand-foreground shadow-xs hover:bg-brand/90 hover:text-brand-foreground',
        // Selected AND today: subtle outer ring so user still knows it's today while keeping high contrast
        isSelectedSingle &&
          isToday &&
          'ring-2 ring-brand/35 ring-offset-1 ring-offset-popover',
        // Range middle
        isRangeMiddle &&
          'rounded-none bg-brand-subtle/60 font-medium text-brand hover:bg-brand-subtle',
        // Disabled
        isDisabled && 'pointer-events-none opacity-35',
        className,
      )}
      {...props}
    />
  );
}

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
      className={cn('w-fit select-none p-3', className)}
      classNames={{
        root: 'w-fit',
        months: 'relative flex flex-col gap-3 sm:flex-row',
        month: 'flex flex-col gap-3',
        month_caption:
          'relative flex h-9 items-center justify-center px-10 text-sm font-semibold text-foreground',
        caption_label: cn(
          'inline-flex items-center gap-1 text-sm font-semibold text-foreground',
          captionLayout === 'dropdown' && 'sr-only',
        ),
        dropdowns: 'inline-flex items-center gap-1.5',
        nav: 'pointer-events-none absolute inset-x-0 top-0 z-10 flex h-9 items-center justify-between',
        button_previous: cn(
          buttonVariants({ variant: 'outline', size: 'icon' }),
          'pointer-events-auto size-8 rounded-lg bg-card p-0 text-muted-foreground shadow-xs hover:border-brand/50 hover:bg-muted/50 hover:text-foreground aria-disabled:pointer-events-none aria-disabled:opacity-35',
        ),
        button_next: cn(
          buttonVariants({ variant: 'outline', size: 'icon' }),
          'pointer-events-auto size-8 rounded-lg bg-card p-0 text-muted-foreground shadow-xs hover:border-brand/50 hover:bg-muted/50 hover:text-foreground aria-disabled:pointer-events-none aria-disabled:opacity-35',
        ),
        month_grid: 'w-full border-collapse',
        weekdays: 'grid grid-cols-7 gap-x-0.5',
        weekday:
          'flex h-8 w-9 items-center justify-center text-[11px] font-medium text-muted-foreground',
        weeks: 'mt-1 flex flex-col gap-1',
        week: 'grid grid-cols-7 gap-x-0.5',
        day: 'relative flex size-9 items-center justify-center p-0 text-center text-sm focus-within:relative focus-within:z-20',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: iconClassName }) => {
          if (orientation === 'left') {
            return (
              <ChevronLeft
                className={cn('size-4 rtl:rotate-180', iconClassName)}
              />
            );
          }
          if (orientation === 'right') {
            return (
              <ChevronRight
                className={cn('size-4 rtl:rotate-180', iconClassName)}
              />
            );
          }
          return <ChevronDown className={cn('size-3.5', iconClassName)} />;
        },
        Dropdown: CalendarDropdown,
        DayButton: CalendarDayButton,
      }}
      {...props}
    />
  );
}
Calendar.displayName = 'Calendar';

export { Calendar, CalendarDayButton };
