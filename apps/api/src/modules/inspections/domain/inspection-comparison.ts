import {
  getInspectionItemLabel,
  isConditionWorsened,
  type InspectionComparisonRowDto,
  type InspectionMeterDeltaDto,
  type InspectionPhotoDto,
  type ItemCondition,
  type PrepaidCardComparisonDto,
} from '@eirady/shared';
import { Decimal } from 'decimal.js';

export interface ComparableInspectionItem {
  id?: string;
  areaKey: string;
  label: string;
  condition: ItemCondition;
  notes: string | null;
  quantity?: number | null;
  room?: string | null;
  estimatedRepairCost?: string | null;
  sortOrder: number;
  photos: InspectionPhotoDto[];
}

export interface ComparableInspectionSnapshot {
  electricityMeter: string | null;
  waterMeter: string | null;
  gasMeter: string | null;
  electricityCardBalance?: string | null;
  waterCardBalance?: string | null;
  gasCardBalance?: string | null;
  electricityCardHandedOver?: boolean | null;
  waterCardHandedOver?: boolean | null;
  gasCardHandedOver?: boolean | null;
  keysCount: number | null;
  items: readonly ComparableInspectionItem[];
}

export interface InspectionComparisonComputation {
  worsenedCount: number;
  totalEstimatedRepairCost: string;
  suggestedDeductionAmount: string;
  meters: {
    electricity: InspectionMeterDeltaDto;
    water: InspectionMeterDeltaDto;
    gas: InspectionMeterDeltaDto;
  };
  prepaidCards: {
    electricity: PrepaidCardComparisonDto;
    water: PrepaidCardComparisonDto;
    gas: PrepaidCardComparisonDto;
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

function computePrepaidCardDelta(
  moveInBalance: string | null | undefined,
  moveOutBalance: string | null | undefined,
  moveInHandedOver: boolean | null | undefined,
  moveOutHandedOver: boolean | null | undefined,
): PrepaidCardComparisonDto {
  const inBal = moveInBalance ?? null;
  const outBal = moveOutBalance ?? null;
  const delta =
    inBal !== null && outBal !== null
      ? new Decimal(outBal).minus(new Decimal(inBal)).toFixed(2)
      : null;
  return {
    moveInBalance: inBal,
    moveOutBalance: outBal,
    balanceDelta: delta,
    moveInHandedOver: moveInHandedOver ?? null,
    moveOutHandedOver: moveOutHandedOver ?? null,
  };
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
  heldDepositBalance = '0.00',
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

  let totalRepairDecimal = new Decimal(0);

  const rows: InspectionComparisonRowDto[] = orderedKeys.map((areaKey, idx) => {
    const inItem = moveInByKey.get(areaKey) ?? null;
    const outItem = moveOutByKey.get(areaKey) ?? null;
    const moveInCondition = inItem?.condition ?? null;
    const moveOutCondition = outItem?.condition ?? null;
    const moveInQuantity = inItem?.quantity ?? null;
    const moveOutQuantity = outItem?.quantity ?? null;
    const quantityDropped =
      moveInQuantity !== null &&
      moveOutQuantity !== null &&
      moveOutQuantity < moveInQuantity;
    const worsened =
      isConditionWorsened(moveInCondition, moveOutCondition) || quantityDropped;

    const estimatedRepairCost = outItem?.estimatedRepairCost ?? null;
    if (estimatedRepairCost !== null) {
      const costDec = new Decimal(estimatedRepairCost);
      if (costDec.gt(0)) {
        totalRepairDecimal = totalRepairDecimal.plus(costDec);
      }
    }

    return {
      areaKey,
      label: outItem?.label ?? inItem?.label ?? areaKey,
      room: outItem?.room ?? inItem?.room ?? null,
      sortOrder: inItem?.sortOrder ?? outItem?.sortOrder ?? idx,
      moveInCondition,
      moveOutCondition,
      moveInQuantity,
      moveOutQuantity,
      quantityDropped,
      moveInNotes: inItem?.notes ?? null,
      moveOutNotes: outItem?.notes ?? null,
      estimatedRepairCost,
      moveInPhotos: inItem?.photos ?? [],
      moveOutPhotos: outItem?.photos ?? [],
      worsened,
      moveOutItemId: outItem?.id ?? null,
      linkedMaintenanceRequestId: null,
    };
  });

  const worsenedRows = rows.filter((r) => r.worsened);

  const heldDecimal = new Decimal(heldDepositBalance || '0');
  const suggestedDeductionAmount =
    totalRepairDecimal.gt(0) && heldDecimal.gt(0)
      ? Decimal.min(totalRepairDecimal, heldDecimal).toFixed(2)
      : totalRepairDecimal.toFixed(2);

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

  const prepaidCards = {
    electricity: computePrepaidCardDelta(
      moveIn?.electricityCardBalance,
      moveOut?.electricityCardBalance,
      moveIn?.electricityCardHandedOver,
      moveOut?.electricityCardHandedOver,
    ),
    water: computePrepaidCardDelta(
      moveIn?.waterCardBalance,
      moveOut?.waterCardBalance,
      moveIn?.waterCardHandedOver,
      moveOut?.waterCardHandedOver,
    ),
    gas: computePrepaidCardDelta(
      moveIn?.gasCardBalance,
      moveOut?.gasCardBalance,
      moveIn?.gasCardHandedOver,
      moveOut?.gasCardHandedOver,
    ),
  };

  const inKeys = moveIn?.keysCount ?? null;
  const outKeys = moveOut?.keysCount ?? null;
  const keysDelta = {
    moveIn: inKeys,
    moveOut: outKeys,
    delta: inKeys !== null && outKeys !== null ? outKeys - inKeys : null,
  };

  const formatRowReason = (
    row: InspectionComparisonRowDto,
    locale: 'ar' | 'en',
  ): string => {
    const label = getInspectionItemLabel(row.areaKey, row.label, locale);
    const parts: string[] = [];
    if (row.quantityDropped) {
      parts.push(
        locale === 'ar'
          ? `الكمية ${row.moveInQuantity} ← ${row.moveOutQuantity}`
          : `Qty ${row.moveInQuantity} → ${row.moveOutQuantity}`,
      );
    }
    if (row.moveOutNotes) {
      parts.push(row.moveOutNotes);
    }
    if (row.estimatedRepairCost && new Decimal(row.estimatedRepairCost).gt(0)) {
      parts.push(
        locale === 'ar'
          ? `${row.estimatedRepairCost} ج.م`
          : `EGP ${row.estimatedRepairCost}`,
      );
    }
    return parts.length > 0 ? `${label} (${parts.join(' - ')})` : label;
  };

  const rowsForReason =
    worsenedRows.length > 0
      ? worsenedRows
      : rows.filter(
          (r) => r.estimatedRepairCost && new Decimal(r.estimatedRepairCost).gt(0),
        );

  const worsenedSummaryAr = rowsForReason.map((r) => formatRowReason(r, 'ar'));
  const worsenedSummaryEn = rowsForReason.map((r) => formatRowReason(r, 'en'));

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
    totalEstimatedRepairCost: totalRepairDecimal.toFixed(2),
    suggestedDeductionAmount,
    meters,
    prepaidCards,
    keysDelta,
    rows,
    suggestedDeductionReasonAr: suggestedDeductionReasonAr.slice(0, 1000),
    suggestedDeductionReasonEn: suggestedDeductionReasonEn.slice(0, 1000),
  };
}
