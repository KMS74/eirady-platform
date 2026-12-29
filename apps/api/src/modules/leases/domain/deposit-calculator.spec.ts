import { calculateDepositSummary } from './deposit-calculator.js';

describe('calculateDepositSummary', () => {
  it('computes collected, deducted, refunded, and held deposit balances while ignoring reversed transactions', () => {
    const summary = calculateDepositSummary('24000.00', [
      { type: 'COLLECTION', amount: '24000.00', status: 'POSTED' },
      { type: 'DEDUCTION', amount: '3500.00', status: 'POSTED' },
      { type: 'REFUND', amount: '5000.00', status: 'REVERSED' },
      { type: 'REFUND', amount: '10500.00', status: 'POSTED' },
    ]);

    expect(summary).toEqual({
      agreedDeposit: '24000.00',
      collectedAmount: '24000.00',
      deductedAmount: '3500.00',
      refundedAmount: '10500.00',
      heldBalance: '10000.00',
      outstandingToCollect: '0.00',
      currency: 'EGP',
    });
  });
});
