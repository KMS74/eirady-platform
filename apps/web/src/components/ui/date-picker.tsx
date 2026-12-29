'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import { format, isValid, parse } from 'date-fns';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { Matcher } from 'react-day-picker';
import { arEG, enUS } from 'react-day-picker/locale';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn, formatCairoDate } from '@/lib/utils';

const DEFAULT_START_MONTH = new Date(2020, 0, 1);
const DEFAULT_END_MONTH = new Date(2040, 11, 31);
const ISO_DATE_FORMAT = 'yyyy-MM-dd';

function parseIsoDate(iso?: string): Date | undefined {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  const parsed = parse(iso, ISO_DATE_FORMAT, new Date());
  return isValid(parsed) ? parsed : undefined;
}

function toIsoDate(date: Date): string {
  return format(date, ISO_DATE_FORMAT);
}

export interface DatePickerProps {
  id?: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder,
  min,
  max,
  disabled = false,
  clearable = false,
  className,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
}: DatePickerProps) {
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const dayPickerLocale = locale === 'ar' ? arEG : enUS;

  const [open, setOpen] = React.useState(false);

  const selectedDate = React.useMemo(() => parseIsoDate(value), [value]);
  const minDate = React.useMemo(() => parseIsoDate(min), [min]);
  const maxDate = React.useMemo(() => parseIsoDate(max), [max]);

  const [displayMonth, setDisplayMonth] = React.useState<Date>(
    () => selectedDate ?? new Date(),
  );

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setDisplayMonth(selectedDate ?? minDate ?? new Date());
    }
    setOpen(nextOpen);
  };

  const disabledMatchers = React.useMemo(() => {
    const matchers: Matcher[] = [];
    if (minDate) matchers.push({ before: minDate });
    if (maxDate) matchers.push({ after: maxDate });
    return matchers.length > 0 ? matchers : undefined;
  }, [minDate, maxDate]);

  const todayIso = React.useMemo(() => toIsoDate(new Date()), []);
  const isTodayDisabled = Boolean(
    (min && todayIso < min) || (max && todayIso > max),
  );

  const handleSelect = (date: Date | undefined) => {
    if (!date) return;
    onChange(toIsoDate(date));
    setOpen(false);
  };

  const handleToday = () => {
    if (isTodayDisabled) return;
    const now = new Date();
    setDisplayMonth(now);
    onChange(toIsoDate(now));
    setOpen(false);
  };

  const handleClear = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    onChange('');
    setOpen(false);
  };

  const displayLabel = value
    ? formatCairoDate(value, locale)
    : (placeholder ?? tCommon('pickDate'));

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <div className="relative flex w-full items-center">
        <PopoverTrigger
          render={
            <button
              id={id}
              type="button"
              disabled={disabled}
              aria-label={ariaLabel}
              data-invalid={ariaInvalid ? 'true' : undefined}
              className={cn(
                'glass-input flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-sm transition-[color,background-color,border-color,box-shadow] duration-150',
                'hover:border-brand/50',
                'focus-visible:border-brand focus-visible:hover:border-brand focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-brand/20',
                'data-popup-open:border-brand data-popup-open:hover:border-brand data-popup-open:ring-[3px] data-popup-open:ring-brand/20',
                'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-input',
                ariaInvalid &&
                  'border-destructive hover:border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20 data-popup-open:border-destructive data-popup-open:ring-destructive/20',
                className,
              )}
            />
          }
        >
          <span
            className={cn(
              'min-w-0 flex-1 truncate tabular-nums',
              clearable && value && !disabled && 'pe-7',
              value ? 'font-medium text-foreground' : 'text-muted-foreground',
            )}
          >
            {displayLabel}
          </span>
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
        </PopoverTrigger>

        {clearable && value && !disabled ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label={tCommon('clear')}
                  className="absolute end-8 flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                />
              }
            >
              <X className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent>{tCommon('clear')}</TooltipContent>
          </Tooltip>
        ) : null}
      </div>

      <PopoverContent
        align="start"
        className="w-auto overflow-hidden rounded-2xl border border-border bg-popover p-0 text-popover-foreground shadow-xl backdrop-blur-none"
      >
        <Calendar
          mode="single"
          dir={dir}
          locale={dayPickerLocale}
          selected={selectedDate}
          onSelect={handleSelect}
          month={displayMonth}
          onMonthChange={setDisplayMonth}
          disabled={disabledMatchers}
          startMonth={minDate ?? DEFAULT_START_MONTH}
          endMonth={maxDate ?? DEFAULT_END_MONTH}
          autoFocus
        />

        <Separator />

        <div className="flex items-center justify-between gap-2 bg-muted/30 px-3 py-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2.5 text-xs font-semibold text-brand hover:bg-brand-subtle/60 hover:text-brand"
            disabled={isTodayDisabled}
            onClick={handleToday}
          >
            {tCommon('today')}
          </Button>
          {clearable && value ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => handleClear()}
            >
              {tCommon('clear')}
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
