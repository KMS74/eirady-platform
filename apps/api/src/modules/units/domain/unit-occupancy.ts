import {
  DEFAULT_CURRENCY,
  UnitOccupancyStatus,
  type LeaseStatus,
  type SupportedCurrency,
  type UnitLeaseBriefDto,
  type UnitOccupancyStatus as UnitOccupancyStatusType,
} from '@pms/shared';
import type { Decimal } from '@prisma/client/runtime/library';
import { toIsoDateString } from '../../../common/utils/date.utils.js';
import { toMoneyString } from '../../../common/utils/decimal.utils.js';

export interface LeaseCandidateForOccupancy {
  id: string;
  tenantId: string;
  tenant: {
    fullName: string;
  };
  startDate: Date;
  endDate: Date;
  terminatedAt?: Date | null;
  monthlyRent: Decimal | string | number;
  currency: string;
  status: LeaseStatus;
}

export interface DerivedUnitOccupancyResult {
  occupancyStatus: UnitOccupancyStatusType;
  activeLease: UnitLeaseBriefDto | null;
}

export function toUnitLeaseBriefDto(
  lease: LeaseCandidateForOccupancy,
): UnitLeaseBriefDto {
  return {
    id: lease.id,
    tenantId: lease.tenantId,
    tenantName: lease.tenant.fullName,
    startDate: toIsoDateString(lease.startDate),
    endDate: toIsoDateString(lease.endDate),
    monthlyRent: toMoneyString(lease.monthlyRent),
    currency: (lease.currency as SupportedCurrency) || DEFAULT_CURRENCY,
    status: lease.status,
  };
}

/**
 * Determines whether a unit is OCCUPIED or VACANT on `referenceIsoDate` (YYYY-MM-DD)
 * strictly from active lease records and their effective date range.
 */
export function deriveUnitOccupancy(
  leases: readonly LeaseCandidateForOccupancy[],
  referenceIsoDate: string,
): DerivedUnitOccupancyResult {
  for (const lease of leases) {
    if (lease.status !== 'ACTIVE') {
      continue;
    }

    const startIso = toIsoDateString(lease.startDate);
    const contractEndIso = toIsoDateString(lease.endDate);
    const effectiveEndIso = lease.terminatedAt
      ? toIsoDateString(lease.terminatedAt) < contractEndIso
        ? toIsoDateString(lease.terminatedAt)
        : contractEndIso
      : contractEndIso;

    if (startIso <= referenceIsoDate && referenceIsoDate <= effectiveEndIso) {
      return {
        occupancyStatus: UnitOccupancyStatus.OCCUPIED,
        activeLease: toUnitLeaseBriefDto(lease),
      };
    }
  }

  return {
    occupancyStatus: UnitOccupancyStatus.VACANT,
    activeLease: null,
  };
}
