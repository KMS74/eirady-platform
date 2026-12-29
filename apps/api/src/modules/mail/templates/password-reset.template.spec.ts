import { buildPasswordResetEmail } from './password-reset.template.js';

describe('buildPasswordResetEmail', () => {
  it('renders Arabic RTL password reset email with escaped HTML', () => {
    const result = buildPasswordResetEmail({
      fullName: 'أحمد <script>alert(1)</script>',
      resetUrl: 'https://app.eirady.com/reset-password?token=abc&foo=bar',
      locale: 'ar',
      expiresInMinutes: 30,
    });

    expect(result.subject).toContain('إعادة تعيين كلمة المرور');
    expect(result.html).toContain('dir="rtl"');
    expect(result.html).not.toContain('<script>');
    expect(result.html).toContain('&lt;script&gt;');
    expect(result.html).toContain('30');
    expect(result.text).toContain(
      'https://app.eirady.com/reset-password?token=abc&foo=bar',
    );
  });

  it('renders English LTR password reset email', () => {
    const result = buildPasswordResetEmail({
      fullName: 'Sara El-Shafei',
      resetUrl: 'https://app.eirady.com/reset-password?token=xyz',
      locale: 'en',
      expiresInMinutes: 30,
    });

    expect(result.subject).toContain('Reset your password');
    expect(result.html).toContain('dir="ltr"');
    expect(result.html).toContain('Sara El-Shafei');
    expect(result.html).toContain('30 minutes');
    expect(result.text).toContain(
      'https://app.eirady.com/reset-password?token=xyz',
    );
  });
});
