'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { Matcher } from 'react-day-picker';
import { arEG, enUS } from 'react-day-picker/locale';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn, formatCairoDate } from '@/lib/utils';

const DEFAULT_START_MONTH = new Date(2020, 0, 1);
const DEFAULT_END_MONTH = new Date(2040, 11, 31);

function parseIsoDate(iso?: string): Date | undefined {
  if (!iso) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return undefined;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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

  React.useEffect(() => {
    if (open) {
      setDisplayMonth(selectedDate ?? minDate ?? new Date());
    }
  }, [open, selectedDate, minDate]);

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
    onChange(todayIso);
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
    <Popover modal open={open} onOpenChange={setOpen}>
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
                'glass-input flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-sm transition-all',
                'hover:border-brand/45 focus-visible:border-brand focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand/25',
                'disabled:cursor-not-allowed disabled:opacity-50',
                ariaInvalid &&
                  'border-destructive focus-visible:ring-destructive/35',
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
          <CalendarIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
        </PopoverTrigger>

        {clearable && value && !disabled ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label={tCommon('clear')}
                  className="absolute end-7 flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                />
              }
            >
              <X className="h-3.5 w-3.5" />
            </TooltipTrigger>
            <TooltipContent>{tCommon('clear')}</TooltipContent>
          </Tooltip>
        ) : null}
      </div>

      <PopoverContent
        align="start"
        className="max-h-[85dvh] w-auto overflow-y-auto overflow-x-hidden"
      >
        <PopoverClose className="sr-only">{tCommon('close')}</PopoverClose>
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

        <div className="flex items-center justify-between gap-2 border-t border-border/70 bg-muted/25 px-3 py-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2.5 text-xs font-medium text-brand hover:bg-brand-subtle/50 hover:text-brand"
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
