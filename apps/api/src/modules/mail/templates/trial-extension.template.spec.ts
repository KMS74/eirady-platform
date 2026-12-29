import { PlanCode, SubscriptionStatus } from '@eirady/shared';
import {
  buildTrialExtensionDecisionEmail,
  buildTrialExtensionFounderEmail,
} from './trial-extension.template.js';

describe('trial-extension.template', () => {
  it('renders founder notification email with escaped landlord details and review URL', () => {
    const rendered = buildTrialExtensionFounderEmail({
      referenceCode: 'EXT-2026-AB12CD',
      landlordName: 'أحمد <script>alert(1)</script>',
      landlordEmail: 'ahmed@example.eg',
      contactPhone: '01157975233',
      activeProperties: 2,
      activeUnits: 8,
      currentPlan: PlanCode.PRO,
      currentStatus: SubscriptionStatus.TRIALING,
      currentTrialEndsAt: '2026-12-27T00:00:00.000Z',
      note: 'Testing with 8 units in Maadi',
      reviewUrl: 'https://app.eirady.com/billing/review-extension?token=secret123',
    });

    expect(rendered.subject).toContain('EXT-2026-AB12CD');
    expect(rendered.html).not.toContain('<script>');
    expect(rendered.html).toContain('ahmed@example.eg');
    expect(rendered.html).toContain('2 active properties');
    expect(rendered.html).toContain('8 active units');
    expect(rendered.html).toContain(
      'https://app.eirady.com/billing/review-extension?token=secret123',
    );
  });

  it('renders Arabic approved email with new end date and founder note', () => {
    const rendered = buildTrialExtensionDecisionEmail({
      referenceCode: 'EXT-2026-AB12CD',
      landlordName: 'أحمد منصور',
      locale: 'ar',
      approved: true,
      grantedDays: 30,
      grantedTrialEndsAt: '2027-01-24T00:00:00.000Z',
      decisionNote: 'أهلاً بك ضمن الملاك الأوائل!',
      dashboardUrl: 'https://app.eirady.com/dashboard',
      billingUrl: 'https://app.eirady.com/settings?tab=billing',
    });

    expect(rendered.subject).toContain('30');
    expect(rendered.html).toContain('dir="rtl"');
    expect(rendered.html).toContain('2027-01-24');
    expect(rendered.html).toContain('أهلاً بك ضمن الملاك الأوائل!');
  });

  it('renders English declined email reassuring Free plan access', () => {
    const rendered = buildTrialExtensionDecisionEmail({
      referenceCode: 'EXT-2026-XY99ZZ',
      landlordName: 'Sara El-Shafei',
      locale: 'en',
      approved: false,
      decisionNote: 'Please try again next month.',
      dashboardUrl: 'https://app.eirady.com/dashboard',
      billingUrl: 'https://app.eirady.com/settings?tab=billing',
    });

    expect(rendered.subject).toContain('EXT-2026-XY99ZZ');
    expect(rendered.html).toContain('Free plan');
    expect(rendered.html).toContain('Please try again next month.');
  });
});
