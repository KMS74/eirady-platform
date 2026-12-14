'use client';

import type { SupportedLocale } from '@pms/shared';
import { Layers } from 'lucide-react';
import { useLocale } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { cn, formatFloorLabel } from '@/lib/utils';

const FLOOR_PRESETS = [
  { value: 'الأرضي', labelAr: 'الأرضي', labelEn: 'Ground', enValue: 'Ground' },
  { value: '1', labelAr: 'الأول', labelEn: '1st', enValue: '1' },
  { value: '2', labelAr: 'الثاني', labelEn: '2nd', enValue: '2' },
  { value: '3', labelAr: 'الثالث', labelEn: '3rd', enValue: '3' },
  { value: '4', labelAr: 'الرابع', labelEn: '4th', enValue: '4' },
  { value: '5', labelAr: 'الخامس', labelEn: '5th', enValue: '5' },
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
