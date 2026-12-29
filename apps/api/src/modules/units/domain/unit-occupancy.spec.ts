import { parseIsoDateToUtcMidnight } from '../../../common/utils/date.utils.js';
import {
  deriveUnitOccupancy,
  type LeaseCandidateForOccupancy,
} from './unit-occupancy.js';

function makeLease(
  overrides: Partial<LeaseCandidateForOccupancy> = {},
): LeaseCandidateForOccupancy {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    tenantId: '00000000-0000-4000-8000-000000000010',
    tenant: { fullName: 'محمد عبد الرحمن' },
    startDate: parseIsoDateToUtcMidnight('2026-01-01'),
    endDate: parseIsoDateToUtcMidnight('2026-12-31'),
    terminatedAt: null,
    monthlyRent: '12000.00',
    currency: 'EGP',
    status: 'ACTIVE',
    ...overrides,
  };
}

describe('deriveUnitOccupancy', () => {
  it('returns VACANT when unit has no leases', () => {
    const result = deriveUnitOccupancy([], '2026-06-15');
    expect(result).toEqual({
      occupancyStatus: 'VACANT',
      activeLease: null,
    });
  });

  it('returns OCCUPIED when an ACTIVE lease covers the reference date (inclusive of start and end)', () => {
    const lease = makeLease();

    expect(deriveUnitOccupancy([lease], '2026-01-01').occupancyStatus).toBe(
      'OCCUPIED',
    );
    expect(deriveUnitOccupancy([lease], '2026-06-15').occupancyStatus).toBe(
      'OCCUPIED',
    );
    expect(deriveUnitOccupancy([lease], '2026-12-31').occupancyStatus).toBe(
      'OCCUPIED',
    );
    expect(deriveUnitOccupancy([lease], '2026-06-15').activeLease?.monthlyRent).toBe(
      '12000.00',
    );
  });

  it('returns VACANT when ACTIVE lease is strictly in the future or past', () => {
    const lease = makeLease({
      startDate: parseIsoDateToUtcMidnight('2027-01-01'),
      endDate: parseIsoDateToUtcMidnight('2027-12-31'),
    });

    expect(deriveUnitOccupancy([lease], '2026-12-31').occupancyStatus).toBe(
      'VACANT',
    );
    expect(deriveUnitOccupancy([lease], '2028-01-01').occupancyStatus).toBe(
      'VACANT',
    );
  });

  it('ignores DRAFT, EXPIRED, and TERMINATED leases covering the reference date', () => {
    const draft = makeLease({ status: 'DRAFT' });
    const expired = makeLease({ status: 'EXPIRED' });
    const terminated = makeLease({ status: 'TERMINATED' });

    expect(
      deriveUnitOccupancy([draft, expired, terminated], '2026-06-15')
        .occupancyStatus,
    ).toBe('VACANT');
  });

  it('respects early terminatedAt date if earlier than contract endDate', () => {
    const lease = makeLease({
      terminatedAt: parseIsoDateToUtcMidnight('2026-05-31'),
    });

    expect(deriveUnitOccupancy([lease], '2026-05-31').occupancyStatus).toBe(
      'OCCUPIED',
    );
    expect(deriveUnitOccupancy([lease], '2026-06-01').occupancyStatus).toBe(
      'VACANT',
    );
  });
});
