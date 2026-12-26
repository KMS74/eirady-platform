import {
  getInspectionItemLabel,
  isConditionWorsened,
  type InspectionComparisonRowDto,
  type InspectionMeterDeltaDto,
  type InspectionPhotoDto,
  type ItemCondition,
} from '@pms/shared';
import Decimal from 'decimal.js';

export interface ComparableInspectionItem {
  areaKey: string;
  label: string;
  condition: ItemCondition;
  notes: string | null;
  sortOrder: number;
  photos: InspectionPhotoDto[];
}

export interface ComparableInspectionSnapshot {
  electricityMeter: string | null;
  waterMeter: string | null;
  gasMeter: string | null;
  keysCount: number | null;
  items: readonly ComparableInspectionItem[];
}

export interface InspectionComparisonComputation {
  worsenedCount: number;
  meters: {
    electricity: InspectionMeterDeltaDto;
    water: InspectionMeterDeltaDto;
    gas: InspectionMeterDeltaDto;
  };
  keysDelta: {
    moveIn: number | null;
    moveOut: number | null;
    delta: number | null;
  };
  rows: InspectionComparisonRowDto[];
  suggestedDeductionReasonAr: string;
  suggestedDeductionReasonEn: string;
}

export function computeMeterDelta(
  moveIn: string | null,
  moveOut: string | null,
): InspectionMeterDeltaDto {
  if (moveIn === null || moveOut === null) {
    return {
      moveIn,
      moveOut,
      delta: null,
      isNegative: false,
    };
  }

  const diff = new Decimal(moveOut).minus(new Decimal(moveIn));
  return {
    moveIn,
    moveOut,
    delta: diff.toFixed(2),
    isNegative: diff.lt(0),
  };
}

/**
 * Pure side-by-side comparison between a lease's MOVE_IN and MOVE_OUT inspections.
 */
export function buildInspectionComparison(
  moveIn: ComparableInspectionSnapshot | null,
  moveOut: ComparableInspectionSnapshot | null,
): InspectionComparisonComputation {
  const moveInByKey = new Map<string, ComparableInspectionItem>();
  for (const item of moveIn?.items ?? []) {
    moveInByKey.set(item.areaKey, item);
  }

  const moveOutByKey = new Map<string, ComparableInspectionItem>();
  for (const item of moveOut?.items ?? []) {
    moveOutByKey.set(item.areaKey, item);
  }

  const orderedKeys: string[] = [];
  const seen = new Set<string>();
  const combined = [...(moveIn?.items ?? []), ...(moveOut?.items ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );
  for (const item of combined) {
    if (!seen.has(item.areaKey)) {
      seen.add(item.areaKey);
      orderedKeys.push(item.areaKey);
    }
  }

  const rows: InspectionComparisonRowDto[] = orderedKeys.map((areaKey, idx) => {
    const inItem = moveInByKey.get(areaKey) ?? null;
    const outItem = moveOutByKey.get(areaKey) ?? null;
    const moveInCondition = inItem?.condition ?? null;
    const moveOutCondition = outItem?.condition ?? null;
    const worsened = isConditionWorsened(moveInCondition, moveOutCondition);

    return {
      areaKey,
      label: outItem?.label ?? inItem?.label ?? areaKey,
      sortOrder: inItem?.sortOrder ?? outItem?.sortOrder ?? idx,
      moveInCondition,
      moveOutCondition,
      moveInNotes: inItem?.notes ?? null,
      moveOutNotes: outItem?.notes ?? null,
      moveInPhotos: inItem?.photos ?? [],
      moveOutPhotos: outItem?.photos ?? [],
      worsened,
    };
  });

  const worsenedRows = rows.filter((r) => r.worsened);

  const meters = {
    electricity: computeMeterDelta(
      moveIn?.electricityMeter ?? null,
      moveOut?.electricityMeter ?? null,
    ),
    water: computeMeterDelta(
      moveIn?.waterMeter ?? null,
      moveOut?.waterMeter ?? null,
    ),
    gas: computeMeterDelta(
      moveIn?.gasMeter ?? null,
      moveOut?.gasMeter ?? null,
    ),
  };

  const inKeys = moveIn?.keysCount ?? null;
  const outKeys = moveOut?.keysCount ?? null;
  const keysDelta = {
    moveIn: inKeys,
    moveOut: outKeys,
    delta: inKeys !== null && outKeys !== null ? outKeys - inKeys : null,
  };

  const worsenedSummaryAr = worsenedRows.map((r) => {
    const label = getInspectionItemLabel(r.areaKey, r.label, 'ar');
    return r.moveOutNotes ? `${label} (${r.moveOutNotes})` : label;
  });

  const worsenedSummaryEn = worsenedRows.map((r) => {
    const label = getInspectionItemLabel(r.areaKey, r.label, 'en');
    return r.moveOutNotes ? `${label} (${r.moveOutNotes})` : label;
  });

  const suggestedDeductionReasonAr =
    worsenedSummaryAr.length > 0
      ? `خصم تلفيات من محضر تسليم الوحدة: ${worsenedSummaryAr.join('، ')}`
      : 'خصم من التأمين بناءً على محضر تسليم الوحدة';

  const suggestedDeductionReasonEn =
    worsenedSummaryEn.length > 0
      ? `Move-out inspection damages: ${worsenedSummaryEn.join(', ')}`
      : 'Security deposit deduction based on move-out inspection';

  return {
    worsenedCount: worsenedRows.length,
    meters,
    keysDelta,
    rows,
    suggestedDeductionReasonAr: suggestedDeductionReasonAr.slice(0, 1000),
    suggestedDeductionReasonEn: suggestedDeductionReasonEn.slice(0, 1000),
  };
}
