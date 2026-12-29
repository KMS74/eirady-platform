import { buildVerificationEmail } from './verification-email.template.js';

describe('buildVerificationEmail', () => {
  it('builds RTL Arabic verification email with escaped user name and exact URL', () => {
    const url = 'https://eirady.eg/verify-email?token=abc_123';
    const result = buildVerificationEmail({
      fullName: 'أحمد <script>alert(1)</script>',
      verificationUrl: url,
      locale: 'ar',
      expiresInHours: 24,
    });

    expect(result.subject).toContain('تأكيد بريدك الإلكتروني');
    expect(result.html).toContain('dir="rtl"');
    expect(result.html).toContain('lang="ar"');
    expect(result.html).toContain(url);
    expect(result.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(result.html).not.toContain('<script>');
    expect(result.text).toContain(url);
    expect(result.text).toContain('24 ساعة');
  });

  it('builds LTR English verification email with exact URL and expiration window', () => {
    const url = 'http://localhost:3000/verify-email?token=xyz_789';
    const result = buildVerificationEmail({
      fullName: 'Sara El-Shafei',
      verificationUrl: url,
      locale: 'en',
      expiresInHours: 12,
    });

    expect(result.subject).toContain('Verify your email address');
    expect(result.html).toContain('dir="ltr"');
    expect(result.html).toContain('lang="en"');
    expect(result.html).toContain('Hello Sara El-Shafei,');
    expect(result.html).toContain(url);
    expect(result.text).toContain(url);
    expect(result.text).toContain('12 hours');
  });
});
