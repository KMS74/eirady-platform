import { PlanCode } from '@eirady/shared';
import { buildBillingLifecycleEmail } from './billing-lifecycle.template.js';

describe('buildBillingLifecycleEmail', () => {
  it('renders Arabic trial ending and soft-downgrade emails with escaped HTML', () => {
    const trial = buildBillingLifecycleEmail({
      kind: 'TRIAL_ENDING_3D',
      fullName: 'أحمد <script>x</script>',
      locale: 'ar',
      billingUrl: 'https://app.eirady.com/settings?tab=billing',
    });
    expect(trial.subject).toContain('3 أيام');
    expect(trial.html).toContain('dir="rtl"');
    expect(trial.html).not.toContain('<script>');

    const downgraded = buildBillingLifecycleEmail({
      kind: 'DOWNGRADED_TO_FREE',
      fullName: 'أحمد منصور',
      locale: 'ar',
      billingUrl: 'https://app.eirady.com/settings?tab=billing',
      plan: PlanCode.PRO,
    });
    expect(downgraded.html).toContain('الباقة المجانية');
    expect(downgraded.html).toContain('بياناتك آمنة');
  });

  it('renders English payment receipt email linking to invoice page', () => {
    const receipt = buildBillingLifecycleEmail({
      kind: 'PAYMENT_RECEIPT',
      fullName: 'Sara El-Shafei',
      locale: 'en',
      billingUrl: 'https://app.eirady.com/settings?tab=billing',
      invoiceUrl: 'https://app.eirady.com/billing/invoices/inv-123',
      plan: PlanCode.STARTER,
      invoiceNumber: 'INV-2026-00001',
      amountEgp: '149.00',
      periodEndDate: '2027-01-19',
    });

    expect(receipt.subject).toContain('INV-2026-00001');
    expect(receipt.html).toContain('149.00 EGP');
    expect(receipt.html).toContain('/billing/invoices/inv-123');
    expect(receipt.text).toContain('2027-01-19');
  });
});
