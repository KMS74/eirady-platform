'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import { ChevronDown, Layers, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn, formatFloorLabel } from '@/lib/utils';

const FLOOR_PRESETS = [
  { value: 'الأرضي', labelAr: 'الأرضي', labelEn: 'Ground', enValue: 'Ground' },
  { value: '1', labelAr: 'الأول', labelEn: '1st', enValue: '1' },
  { value: '2', labelAr: 'الثاني', labelEn: '2nd', enValue: '2' },
  { value: '3', labelAr: 'الثالث', labelEn: '3rd', enValue: '3' },
  { value: '4', labelAr: 'الرابع', labelEn: '4th', enValue: '4' },
  { value: '5', labelAr: 'الخامس', labelEn: '5th', enValue: '5' },
] as const;

const SPECIAL_FLOOR_PRESETS = [
  {
    value: 'البدروم',
    enValue: 'Basement',
    labelAr: 'البدروم',
    labelEn: 'Basement',
  },
  { value: 'الأرضي', enValue: 'Ground', labelAr: 'الأرضي', labelEn: 'Ground' },
  {
    value: 'الميزانين',
    enValue: 'Mezzanine',
    labelAr: 'الميزانين',
    labelEn: 'Mezzanine',
  },
  { value: 'الرووف', enValue: 'Roof', labelAr: 'الرووف', labelEn: 'Roof' },
] as const;

const NUMBERED_FLOOR_PRESETS = [
  { value: '1', labelAr: 'الأول', labelEn: '1st' },
  { value: '2', labelAr: 'الثاني', labelEn: '2nd' },
  { value: '3', labelAr: 'الثالث', labelEn: '3rd' },
  { value: '4', labelAr: 'الرابع', labelEn: '4th' },
  { value: '5', labelAr: 'الخامس', labelEn: '5th' },
  { value: '6', labelAr: 'السادس', labelEn: '6th' },
  { value: '7', labelAr: 'السابع', labelEn: '7th' },
  { value: '8', labelAr: 'الثامن', labelEn: '8th' },
  { value: '9', labelAr: 'التاسع', labelEn: '9th' },
  { value: '10', labelAr: 'العاشر', labelEn: '10th' },
  { value: '11', labelAr: '11', labelEn: '11th' },
  { value: '12', labelAr: '12', labelEn: '12th' },
] as const;

/**
 * Renders a unit's floor as a clean neutral pill with localized Egyptian floor naming,
 * or an em-dash when no floor is set.
 */
export function FloorBadge({
  floor,
  className,
}: {
  floor?: string | null;
  className?: string;
}) {
  const locale = useLocale() as SupportedLocale;
  const trimmed = floor?.trim();

  if (!trimmed) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <Badge variant="neutral" className={cn('font-medium', className)}>
      <Layers className="h-3 w-3 text-muted-foreground" />
      <span>{formatFloorLabel(trimmed, locale)}</span>
    </Badge>
  );
}

/**
 * Quick-pick chips for common Egyptian floors (Ground = shops, 1st = first floor above ground, etc.).
 */
export function FloorQuickPresets({
  value,
  onSelect,
}: {
  value?: string;
  onSelect: (nextValue: string) => void;
}) {
  const locale = useLocale() as SupportedLocale;
  const isAr = locale === 'ar';
  const currentLabel = formatFloorLabel(value, locale);

  return (
    <div className="flex flex-wrap items-center gap-1 pt-0.5">
      {FLOOR_PRESETS.map((preset) => {
        const targetVal = isAr ? preset.value : preset.enValue;
        const isActive =
          Boolean(value?.trim()) &&
          currentLabel === formatFloorLabel(targetVal, locale);

        return (
          <button
            key={preset.value}
            type="button"
            onClick={() => onSelect(targetVal)}
            className={cn(
              'rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors',
              isActive
                ? 'border-brand/50 bg-brand-subtle text-brand'
                : 'border-border/70 bg-muted/30 text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground',
            )}
          >
            {isAr ? preset.labelAr : preset.labelEn}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Compact clickable floor chip + modal-safe popover picker (quick presets + custom floor input).
 * Ideal for dense per-unit lists inside dialogs.
 */
export function FloorPickerPopover({
  value,
  onChange,
  isCustomOverride = false,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (nextValue: string) => void;
  isCustomOverride?: boolean;
  ariaLabel?: string;
  className?: string;
}) {
  const tUnits = useTranslations('units');
  const locale = useLocale() as SupportedLocale;
  const isAr = locale === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';

  const [open, setOpen] = React.useState(false);

  const trimmed = value.trim();
  const hasFloor = trimmed.length > 0;
  const formattedLabel = hasFloor ? formatFloorLabel(trimmed, locale) : '';

  const handleSelectPreset = (nextVal: string) => {
    onChange(nextVal);
    setOpen(false);
  };

  const handleClear = () => {
    onChange('');
    setOpen(false);
  };

  return (
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={ariaLabel ?? tUnits('duplicate.selectFloorTitle')}
            title={formattedLabel || tUnits('duplicate.selectFloorTitle')}
            className={cn(
              'inline-flex h-6 max-w-[116px] shrink-0 items-center gap-1 rounded-md border px-1.5 text-[11px] font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand/35',
              hasFloor
                ? isCustomOverride
                  ? 'border-brand/45 bg-brand-subtle/80 text-brand hover:bg-brand-subtle'
                  : 'border-border/70 bg-muted/50 text-foreground/85 hover:border-border hover:bg-muted'
                : isCustomOverride
                  ? 'border-dashed border-brand/45 bg-brand-subtle/30 text-brand/80 hover:bg-brand-subtle/50'
                  : 'border-dashed border-border/80 bg-transparent text-muted-foreground hover:border-brand/40 hover:text-foreground',
              className,
            )}
          />
        }
      >
        <Layers className="h-3 w-3 shrink-0 opacity-75" />
        <span className="truncate">
          {hasFloor ? formattedLabel : tUnits('duplicate.noFloorShort')}
        </span>
        <ChevronDown className="h-2.5 w-2.5 shrink-0 opacity-60" />
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={6}
        className="w-72 overflow-hidden p-0"
      >
        <PopoverClose className="sr-only">Close</PopoverClose>
        <div dir={dir} className="space-y-2.5 p-3">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Layers className="h-3.5 w-3.5 text-brand" />
              <span>{tUnits('duplicate.selectFloorTitle')}</span>
            </div>
            {hasFloor ? (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="h-3 w-3" />
                <span>{tUnits('duplicate.clearFloor')}</span>
              </button>
            ) : null}
          </div>

          {/* Special Floors */}
          <div className="grid grid-cols-4 gap-1.5">
            {SPECIAL_FLOOR_PRESETS.map((preset) => {
              const targetVal = isAr ? preset.value : preset.enValue;
              const isActive =
                hasFloor &&
                formattedLabel === formatFloorLabel(targetVal, locale);
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => handleSelectPreset(targetVal)}
                  className={cn(
                    'rounded-lg border px-1.5 py-1.5 text-center text-[11px] font-medium transition-colors',
                    isActive
                      ? 'border-brand/60 bg-brand-subtle font-semibold text-brand'
                      : 'border-border/70 bg-muted/30 text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground',
                  )}
                >
                  {isAr ? preset.labelAr : preset.labelEn}
                </button>
              );
            })}
          </div>

          {/* Numbered Floors 1 - 12 */}
          <div className="grid grid-cols-4 gap-1.5">
            {NUMBERED_FLOOR_PRESETS.map((preset) => {
              const isActive =
                hasFloor &&
                formattedLabel === formatFloorLabel(preset.value, locale);
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => handleSelectPreset(preset.value)}
                  className={cn(
                    'rounded-lg border px-1.5 py-1.5 text-center text-[11px] font-medium tabular-nums transition-colors',
                    isActive
                      ? 'border-brand/60 bg-brand-subtle font-semibold text-brand'
                      : 'border-border/70 bg-background/60 text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground',
                  )}
                >
                  {isAr ? preset.labelAr : preset.labelEn}
                </button>
              );
            })}
          </div>

          {/* Custom Floor Input */}
          <div className="border-t border-border/70 pt-2.5">
            <Input
              maxLength={30}
              className="h-8 text-xs"
              placeholder={tUnits('duplicate.customFloorPlaceholder')}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.stopPropagation();
                  setOpen(false);
                }
              }}
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
