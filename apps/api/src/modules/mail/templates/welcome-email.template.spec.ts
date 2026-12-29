import { buildWelcomeEmail } from './welcome-email.template.js';

describe('buildWelcomeEmail', () => {
  it('builds RTL Arabic welcome email with escaped name, trial days, and dashboard URL', () => {
    const dashboardUrl = 'https://eirady.eg/dashboard';
    const result = buildWelcomeEmail({
      fullName: 'أحمد <img src=x onerror=alert(1)>',
      dashboardUrl,
      locale: 'ar',
      trialDays: 14,
    });

    expect(result.subject).toContain('مرحباً بك في إيرادي');
    expect(result.html).toContain('dir="rtl"');
    expect(result.html).toContain('lang="ar"');
    expect(result.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(result.html).not.toContain('<img src=x');
    expect(result.html).toContain(dashboardUrl);
    expect(result.html).toContain('14 يوماً');
    expect(result.text).toContain(dashboardUrl);
  });

  it('builds LTR English welcome email with trial days and dashboard URL', () => {
    const dashboardUrl = 'http://localhost:3000/dashboard';
    const result = buildWelcomeEmail({
      fullName: 'Sara El-Shafei',
      dashboardUrl,
      locale: 'en',
      trialDays: 14,
    });

    expect(result.subject).toContain('Welcome to Eirady');
    expect(result.html).toContain('dir="ltr"');
    expect(result.html).toContain('lang="en"');
    expect(result.html).toContain('Welcome to Eirady, Sara El-Shafei!');
    expect(result.html).toContain('14-day Pro free trial');
    expect(result.html).toContain(dashboardUrl);
    expect(result.text).toContain(dashboardUrl);
  });
});
