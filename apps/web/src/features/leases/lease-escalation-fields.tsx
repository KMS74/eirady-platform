'use client';

import * as React from 'react';
import {
  DEFAULT_ESCALATION_INTERVAL_MONTHS,
  RentEscalationType,
  RentRoundingMode,
  computeEscalationTimeline,
  type RentEscalationType as RentEscalationTypeValue,
  type RentRoundingMode as RentRoundingModeValue,
  type SupportedLocale,
} from '@pms/shared';
import { Info, TrendingUp } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';

const QUICK_PERCENT_VALUES = [5, 10, 15, 20] as const;
const QUICK_FIXED_VALUES = [500, 1000, 1500, 2000] as const;
const QUICK_INTERVAL_MONTHS = [6, 12, 24] as const;

const ESCALATION_TYPE_OPTIONS: readonly RentEscalationTypeValue[] = [
  RentEscalationType.NONE,
  RentEscalationType.PERCENT,
  RentEscalationType.FIXED_AMOUNT,
];

const ROUNDING_OPTIONS: readonly RentRoundingModeValue[] = [
  RentRoundingMode.NEAREST_1,
  RentRoundingMode.NEAREST_5,
  RentRoundingMode.NEAREST_10,
  RentRoundingMode.NONE,
];

export interface LeaseEscalationFieldsProps {
  idPrefix: string;
  escalationType: RentEscalationTypeValue;
  escalationValue: number | '' | null | undefined;
  escalationIntervalMonths: number;
  escalationRounding: RentRoundingModeValue;
  onTypeChange: (value: RentEscalationTypeValue) => void;
  onValueChange: (value: number | null) => void;
  onIntervalChange: (value: number) => void;
  onRoundingChange: (value: RentRoundingModeValue) => void;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  valueError?: string;
  intervalError?: string;
  disabled?: boolean;
}

export function LeaseEscalationFields({
  idPrefix,
  escalationType,
  escalationValue,
  escalationIntervalMonths,
  escalationRounding,
  onTypeChange,
  onValueChange,
  onIntervalChange,
  onRoundingChange,
  startDate,
  endDate,
  monthlyRent,
  valueError,
  intervalError,
  disabled = false,
}: LeaseEscalationFieldsProps) {
  const tLeases = useTranslations('leases');
  const tApp = useTranslations('app');
  const locale = useLocale() as SupportedLocale;

  const isEnabled = escalationType !== RentEscalationType.NONE;
  const numericValue =
    escalationValue === '' ||
    escalationValue === null ||
    escalationValue === undefined
      ? null
      : Number(escalationValue);

  const previewTimeline = React.useMemo(() => {
    if (
      !isEnabled ||
      !startDate ||
      !endDate ||
      endDate < startDate ||
      !Number.isFinite(monthlyRent) ||
      monthlyRent <= 0 ||
      numericValue === null ||
      !Number.isFinite(numericValue) ||
      numericValue <= 0 ||
      !Number.isInteger(escalationIntervalMonths) ||
      escalationIntervalMonths < 1
    ) {
      return null;
    }

    if (
      escalationType === RentEscalationType.PERCENT &&
      numericValue > 100
    ) {
      return null;
    }

    try {
      return computeEscalationTimeline({
        startDateIso: startDate,
        endDateIso: endDate,
        baseMonthlyRent: monthlyRent,
        escalation: {
          type: escalationType,
          value: numericValue,
          intervalMonths: escalationIntervalMonths,
          rounding: escalationRounding,
        },
        todayIso: startDate,
      });
    } catch {
      return null;
    }
  }, [
    isEnabled,
    startDate,
    endDate,
    monthlyRent,
    escalationType,
    numericValue,
    escalationIntervalMonths,
    escalationRounding,
  ]);

  const roundingItems = React.useMemo(
    () =>
      Object.fromEntries(
        ROUNDING_OPTIONS.map((mode) => [
          mode,
          tLeases(`escalation.roundingModes.${mode}`),
        ]),
      ),
    [tLeases],
  );

  return (
    <div className="space-y-3.5 rounded-xl border border-border/75 bg-muted/20 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <TrendingUp className="h-4 w-4 text-brand" />
            <span>{tLeases('escalation.sectionTitle')}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {tLeases('escalation.sectionHint')}
          </p>
        </div>
      </div>

      {/* Type segmented control */}
      <div
        role="radiogroup"
        aria-label={tLeases('escalation.typeLabel')}
        className="grid grid-cols-3 gap-1.5 rounded-lg border border-border/70 bg-background/70 p-1"
      >
        {ESCALATION_TYPE_OPTIONS.map((option) => {
          const selected = escalationType === option;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => {
                onTypeChange(option);
                if (option === RentEscalationType.NONE) {
                  onValueChange(null);
                } else if (
                  numericValue === null ||
                  numericValue <= 0 ||
                  (option === RentEscalationType.PERCENT && numericValue > 100)
                ) {
                  onValueChange(
                    option === RentEscalationType.PERCENT ? 10 : 500,
                  );
                }
                if (
                  !Number.isInteger(escalationIntervalMonths) ||
                  escalationIntervalMonths < 1
                ) {
                  onIntervalChange(DEFAULT_ESCALATION_INTERVAL_MONTHS);
                }
              }}
              className={cn(
                'rounded-md px-2.5 py-1.5 text-xs font-medium transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
                selected
                  ? 'bg-brand text-brand-foreground shadow-xs'
                  : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
              )}
            >
              {tLeases(`escalation.types.${option}`)}
            </button>
          );
        })}
      </div>

      {isEnabled ? (
        <div className="space-y-3.5 pt-1">
          <div className="grid gap-3 sm:grid-cols-3">
            {/* Value */}
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-esc-value`} className="text-xs">
                {escalationType === RentEscalationType.PERCENT
                  ? tLeases('escalation.percentValueLabel')
                  : tLeases('escalation.fixedValueLabel')}
              </Label>
              <InputGroup>
                <InputGroupInput
                  id={`${idPrefix}-esc-value`}
                  type="number"
                  step={
                    escalationType === RentEscalationType.PERCENT
                      ? '0.5'
                      : '50'
                  }
                  min="0.01"
                  max={
                    escalationType === RentEscalationType.PERCENT
                      ? '100'
                      : '999999999'
                  }
                  dir="ltr"
                  disabled={disabled}
                  value={numericValue ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') {
                      onValueChange(null);
                      return;
                    }
                    const parsed = Number(raw);
                    onValueChange(Number.isFinite(parsed) ? parsed : null);
                  }}
                  aria-invalid={Boolean(valueError)}
                  className="font-semibold tabular-nums rtl:text-right"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>
                    {escalationType === RentEscalationType.PERCENT
                      ? '%'
                      : tApp('currencyCode')}
                  </InputGroupText>
                </InputGroupAddon>
              </InputGroup>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {(escalationType === RentEscalationType.PERCENT
                  ? QUICK_PERCENT_VALUES
                  : QUICK_FIXED_VALUES
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={disabled}
                    onClick={() => onValueChange(preset)}
                    className={cn(
                      'rounded border px-1.5 py-0.5 text-[10px] font-medium tabular-nums transition-colors',
                      numericValue === preset
                        ? 'border-brand bg-brand text-brand-foreground'
                        : 'border-border/70 bg-card text-muted-foreground hover:border-brand/50 hover:text-foreground',
                    )}
                  >
                    {escalationType === RentEscalationType.PERCENT
                      ? `${preset}%`
                      : preset}
                  </button>
                ))}
              </div>
              {valueError ? (
                <p className="text-xs text-destructive">{valueError}</p>
              ) : null}
            </div>

            {/* Interval months */}
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-esc-interval`} className="text-xs">
                {tLeases('escalation.intervalLabel')}
              </Label>
              <InputGroup>
                <Input
                  id={`${idPrefix}-esc-interval`}
                  type="number"
                  min={1}
                  max={60}
                  dir="ltr"
                  disabled={disabled}
                  value={escalationIntervalMonths || ''}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    onIntervalChange(Number.isFinite(parsed) ? parsed : 12);
                  }}
                  aria-invalid={Boolean(intervalError)}
                  className="border-0 bg-transparent tabular-nums shadow-none focus-visible:ring-0 rtl:text-right"
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>
                    {tLeases('escalation.monthsUnit')}
                  </InputGroupText>
                </InputGroupAddon>
              </InputGroup>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {QUICK_INTERVAL_MONTHS.map((months) => (
                  <button
                    key={months}
                    type="button"
                    disabled={disabled}
                    onClick={() => onIntervalChange(months)}
                    className={cn(
                      'rounded border px-1.5 py-0.5 text-[10px] font-medium tabular-nums transition-colors',
                      escalationIntervalMonths === months
                        ? 'border-brand bg-brand text-brand-foreground'
                        : 'border-border/70 bg-card text-muted-foreground hover:border-brand/50 hover:text-foreground',
                    )}
                  >
                    {tLeases('escalation.everyMonthsShort', { count: months })}
                  </button>
                ))}
              </div>
              {intervalError ? (
                <p className="text-xs text-destructive">{intervalError}</p>
              ) : null}
            </div>

            {/* Rounding */}
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-esc-rounding`} className="text-xs">
                {tLeases('escalation.roundingLabel')}
              </Label>
              <Select
                items={roundingItems}
                disabled={disabled}
                value={escalationRounding}
                onValueChange={(v) => {
                  if (v) onRoundingChange(v as RentRoundingModeValue);
                }}
              >
                <SelectTrigger id={`${idPrefix}-esc-rounding`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROUNDING_OPTIONS.map((mode) => (
                    <SelectItem key={mode} value={mode}>
                      {tLeases(`escalation.roundingModes.${mode}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Live Step Preview */}
          {previewTimeline && previewTimeline.steps.length > 0 ? (
            <div className="rounded-lg border border-border/70 bg-card/85 p-3">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-foreground">
                <span>{tLeases('escalation.previewTitle')}</span>
                <span className="font-normal text-muted-foreground">
                  {tLeases('escalation.previewStepsCount', {
                    count: previewTimeline.steps.length,
                  })}
                </span>
              </div>

              {previewTimeline.steps.length === 1 ? (
                <p className="flex items-start gap-2 text-xs text-muted-foreground">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                  <span>{tLeases('escalation.shortTermHint')}</span>
                </p>
              ) : (
                <div className="divide-y divide-border/60 text-xs">
                  {previewTimeline.steps.slice(0, 6).map((step, idx) => (
                    <div
                      key={`${step.stepIndex}-${step.effectiveFrom}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-1.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'inline-flex h-5 items-center rounded px-1.5 text-[11px] font-medium',
                            idx === 0
                              ? 'bg-muted text-muted-foreground'
                              : 'bg-brand-subtle text-brand',
                          )}
                        >
                          {idx === 0
                            ? tLeases('escalation.stepBase')
                            : tLeases('escalation.stepNumber', { number: idx })}
                        </span>
                        <span className="text-muted-foreground tabular-nums">
                          {formatCairoDate(step.effectiveFrom, locale)}
                        </span>
                      </div>
                      <span className="font-semibold text-foreground tabular-nums">
                        {formatEgp(step.monthlyRent, locale)}
                      </span>
                    </div>
                  ))}
                  {previewTimeline.steps.length > 6 ? (
                    <p className="pt-1.5 text-[11px] text-muted-foreground">
                      {tLeases('escalation.moreStepsCount', {
                        count: previewTimeline.steps.length - 6,
                      })}
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
