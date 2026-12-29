import { BadRequestException, ConflictException } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { ZERO_DECIMAL } from '../../../common/utils/decimal.utils.js';

export interface AllocatableScheduleState {
  id: string;
  dueDateIso: string;
  periodStartIso: string;
  amountDue: Decimal;
  alreadyAllocated: Decimal;
  isVoided: boolean;
}

export interface ManualAllocationRequest {
  rentScheduleId: string;
  amount: Decimal | string | number;
}

export interface PlannedAllocation {
  rentScheduleId: string;
  amount: Decimal;
}

export interface AllocationPlanResult {
  allocations: PlannedAllocation[];
  totalAllocated: Decimal;
  unallocatedRemainder: Decimal;
}

/**
 * Pure Decimal FIFO (Oldest Due First) allocation engine.
 * Guarantees:
 * - No allocation exceeds a schedule's remaining unpaid amount.
 * - Total allocations never exceed availableAmount.
 * - Voided or already-paid schedules are skipped.
 */
export function computeFifoAllocationPlan(
  availableAmountInput: Decimal | string | number,
  schedules: readonly AllocatableScheduleState[],
): AllocationPlanResult {
  const available = new Decimal(availableAmountInput);
  if (available.lte(ZERO_DECIMAL)) {
    throw new BadRequestException('Allocation amount must be greater than zero');
  }

  const ordered = [...schedules]
    .filter((s) => !s.isVoided)
    .sort((a, b) => {
      const dueCmp = a.dueDateIso.localeCompare(b.dueDateIso);
      if (dueCmp !== 0) return dueCmp;
      const periodCmp = a.periodStartIso.localeCompare(b.periodStartIso);
      if (periodCmp !== 0) return periodCmp;
      return a.id.localeCompare(b.id);
    });

  let remainingToAllocate = available;
  let totalAllocated = ZERO_DECIMAL;
  const allocations: PlannedAllocation[] = [];

  for (const sched of ordered) {
    if (remainingToAllocate.lte(ZERO_DECIMAL)) {
      break;
    }

    const scheduleRemaining = sched.amountDue.minus(sched.alreadyAllocated);
    if (scheduleRemaining.lte(ZERO_DECIMAL)) {
      continue;
    }

    const slice = Decimal.min(remainingToAllocate, scheduleRemaining);
    allocations.push({
      rentScheduleId: sched.id,
      amount: slice,
    });

    totalAllocated = totalAllocated.plus(slice);
    remainingToAllocate = remainingToAllocate.minus(slice);
  }

  return {
    allocations,
    totalAllocated,
    unallocatedRemainder: remainingToAllocate,
  };
}

/**
 * Pure Decimal Manual allocation validator & planner.
 * Strictly enforces:
 * - No duplicate target schedule IDs.
 * - Every target schedule exists on the lease and is not voided.
 * - Every requested slice is > 0 and <= schedule's remaining unpaid balance.
 * - Sum of all slices <= availableAmount (any remainder becomes lease credit).
 */
export function computeManualAllocationPlan(
  availableAmountInput: Decimal | string | number,
  schedules: readonly AllocatableScheduleState[],
  requests: readonly ManualAllocationRequest[],
): AllocationPlanResult {
  const available = new Decimal(availableAmountInput);
  if (available.lte(ZERO_DECIMAL)) {
    throw new BadRequestException('Allocation amount must be greater than zero');
  }

  const scheduleById = new Map(schedules.map((s) => [s.id, s]));
  const seenScheduleIds = new Set<string>();
  const allocations: PlannedAllocation[] = [];
  let totalAllocated = ZERO_DECIMAL;

  for (const req of requests) {
    if (seenScheduleIds.has(req.rentScheduleId)) {
      throw new BadRequestException(
        'Duplicate rentScheduleId in manual allocations list',
      );
    }
    seenScheduleIds.add(req.rentScheduleId);

    const target = scheduleById.get(req.rentScheduleId);
    if (!target) {
      throw new BadRequestException(
        'Selected rent schedule does not belong to this lease',
      );
    }
    if (target.isVoided) {
      throw new ConflictException(
        'Cannot allocate payment to a voided rent schedule',
      );
    }

    const reqAmount = new Decimal(req.amount);
    if (reqAmount.lte(ZERO_DECIMAL)) {
      throw new BadRequestException(
        'Each manual allocation amount must be greater than zero',
      );
    }

    const scheduleRemaining = target.amountDue.minus(target.alreadyAllocated);
    if (reqAmount.gt(scheduleRemaining)) {
      throw new ConflictException(
        `Allocation (${reqAmount.toFixed(2)}) exceeds remaining balance (${Decimal.max(ZERO_DECIMAL, scheduleRemaining).toFixed(2)}) for rent schedule`,
      );
    }

    allocations.push({
      rentScheduleId: target.id,
      amount: reqAmount,
    });
    totalAllocated = totalAllocated.plus(reqAmount);
  }

  if (totalAllocated.gt(available)) {
    throw new ConflictException(
      `Total allocations (${totalAllocated.toFixed(2)}) exceed available payment amount (${available.toFixed(2)})`,
    );
  }

  return {
    allocations,
    totalAllocated,
    unallocatedRemainder: available.minus(totalAllocated),
  };
}
