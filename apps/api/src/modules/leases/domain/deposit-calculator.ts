import {
  DEFAULT_CURRENCY,
  type DepositSummaryDto,
  type SupportedCurrency,
} from '@pms/shared';
import { Decimal } from 'decimal.js';
import { ZERO_DECIMAL } from '../../../common/utils/decimal.utils.js';

export interface DepositEntryForSummary {
  type: 'COLLECTION' | 'DEDUCTION' | 'REFUND' | string;
  amount: Decimal | { toFixed: (dp: number) => string } | string;
  status: 'POSTED' | 'REVERSED' | string;
}

export function calculateDepositSummary(
  agreedDepositInput: Decimal | { toFixed: (dp: number) => string } | string,
  entries: readonly DepositEntryForSummary[],
  currency: SupportedCurrency = DEFAULT_CURRENCY,
): DepositSummaryDto {
  const agreed = new Decimal(
    typeof agreedDepositInput === 'string'
      ? agreedDepositInput
      : agreedDepositInput.toFixed(2),
  );

  let collected = ZERO_DECIMAL;
  let deducted = ZERO_DECIMAL;
  let refunded = ZERO_DECIMAL;

  for (const entry of entries) {
    if (entry.status !== 'POSTED') {
      continue;
    }
    const amt = new Decimal(
      typeof entry.amount === 'string' ? entry.amount : entry.amount.toFixed(2),
    );
    if (entry.type === 'COLLECTION') {
      collected = collected.plus(amt);
    } else if (entry.type === 'DEDUCTION') {
      deducted = deducted.plus(amt);
    } else if (entry.type === 'REFUND') {
      refunded = refunded.plus(amt);
    }
  }

  const heldBalance = Decimal.max(
    ZERO_DECIMAL,
    collected.minus(deducted).minus(refunded),
  );
  const outstandingToCollect = Decimal.max(
    ZERO_DECIMAL,
    agreed.minus(collected),
  );

  return {
    agreedDeposit: agreed.toFixed(2),
    collectedAmount: collected.toFixed(2),
    deductedAmount: deducted.toFixed(2),
    refundedAmount: refunded.toFixed(2),
    heldBalance: heldBalance.toFixed(2),
    outstandingToCollect: outstandingToCollect.toFixed(2),
    currency,
  };
}
