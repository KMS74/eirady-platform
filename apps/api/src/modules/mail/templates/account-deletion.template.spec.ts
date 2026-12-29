import { buildAccountDeletionEmail } from './account-deletion.template.js';

describe('buildAccountDeletionEmail', () => {
  it('renders Arabic scheduled deletion email with cancel link', () => {
    const res = buildAccountDeletionEmail({
      fullName: 'أحمد منصور',
      locale: 'ar',
      privacySettingsUrl: 'https://app.eirady.com/settings?tab=privacy',
      scheduledForDate: '2027-01-02',
      canceled: false,
    });
    expect(res.subject).toContain('جدولة حذف حسابك');
    expect(res.html).toContain('2027-01-02');
    expect(res.html).toContain('/settings?tab=privacy');
  });

  it('renders English canceled deletion email', () => {
    const res = buildAccountDeletionEmail({
      fullName: 'Sara',
      locale: 'en',
      privacySettingsUrl: 'https://app.eirady.com/settings?tab=privacy',
      canceled: true,
    });
    expect(res.subject).toContain('Account deletion canceled');
    expect(res.html).toContain('remain active');
  });
});
