import { buildPasswordChangedEmail } from './password-changed.template.js';

describe('buildPasswordChangedEmail', () => {
  it('renders Arabic RTL notice for password reset', () => {
    const result = buildPasswordChangedEmail({
      fullName: 'أحمد منصور',
      loginUrl: 'https://app.eirady.com/login',
      locale: 'ar',
      viaReset: true,
    });

    expect(result.subject).toContain('تم تغيير كلمة المرور');
    expect(result.html).toContain('dir="rtl"');
    expect(result.html).toContain('جميع الجلسات النشطة');
    expect(result.text).toContain('https://app.eirady.com/login');
  });

  it('renders English LTR notice for in-settings password change', () => {
    const result = buildPasswordChangedEmail({
      fullName: 'Sara <b>Admin</b>',
      loginUrl: 'https://app.eirady.com/login',
      locale: 'en',
      viaReset: false,
    });

    expect(result.subject).toContain('Your password was changed');
    expect(result.html).toContain('dir="ltr"');
    expect(result.html).toContain('all other active sessions');
    expect(result.html).not.toContain('<b>Admin</b>');
  });
});
