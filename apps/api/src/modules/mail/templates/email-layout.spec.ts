import { renderBrandedEmailShell } from './email-layout.js';

describe('renderBrandedEmailShell', () => {
  const originalPublicUrl = process.env.APP_PUBLIC_URL;

  afterEach(() => {
    if (originalPublicUrl === undefined) {
      delete process.env.APP_PUBLIC_URL;
    } else {
      process.env.APP_PUBLIC_URL = originalPublicUrl;
    }
  });

  it('embeds the Eirady logo derived from ctaUrl origin in Arabic RTL layout', () => {
    delete process.env.APP_PUBLIC_URL;
    const html = renderBrandedEmailShell({
      locale: 'ar',
      subject: 'تأكيد الحساب',
      greeting: 'مرحباً كريم،',
      paragraphsHtml: ['يرجى تأكيد بريدك الإلكتروني للمتابعة.'],
      ctaLabel: 'تأكيد البريد الإلكتروني',
      ctaUrl: 'https://eirady.eg/verify-email?token=test123',
      footerNote: 'إذا لم تطلب هذا البريد يمكنك تجاهله.',
    });

    expect(html).toContain('dir="rtl"');
    expect(html).toContain('src="https://eirady.eg/brand/eirady-icon-192.png"');
    expect(html).toContain('alt="إيرادي"');
    expect(html).toContain('#0f2d27');
    expect(html).toContain('eirady.eg');
  });

  it('prefers APP_PUBLIC_URL when configured and supports custom logoUrl override', () => {
    process.env.APP_PUBLIC_URL = 'https://app.eirady.eg/';
    const html = renderBrandedEmailShell({
      locale: 'en',
      subject: 'Welcome to Eirady',
      greeting: 'Hello Kareem,',
      paragraphsHtml: ['Your workspace is ready.'],
      ctaLabel: 'Open Dashboard',
      ctaUrl: 'http://localhost:3000/dashboard',
      footerNote: 'Official Eirady notification.',
    });

    expect(html).toContain('dir="ltr"');
    expect(html).toContain(
      'src="https://app.eirady.eg/brand/eirady-icon-192.png"',
    );
    expect(html).toContain('alt="Eirady"');

    const customLogoHtml = renderBrandedEmailShell({
      locale: 'en',
      subject: 'Custom Logo',
      greeting: 'Hi,',
      paragraphsHtml: ['Body'],
      ctaLabel: 'Continue',
      ctaUrl: 'https://eirady.eg/dashboard',
      footerNote: 'Footer',
      logoUrl: 'https://cdn.eirady.eg/logo.png',
    });

    expect(customLogoHtml).toContain('src="https://cdn.eirady.eg/logo.png"');
  });

  it('falls back to public HTTPS logo origin when APP_PUBLIC_URL is localhost', () => {
    process.env.APP_PUBLIC_URL = 'http://localhost:3000';
    const html = renderBrandedEmailShell({
      locale: 'en',
      subject: 'Local Dev Test',
      greeting: 'Hello,',
      paragraphsHtml: ['Testing email logo in Gmail from localhost.'],
      ctaLabel: 'Open App',
      ctaUrl: 'http://localhost:3000/dashboard',
      footerNote: 'Footer',
    });

    expect(html).toContain(
      'src="https://eirady.vercel.app/brand/eirady-icon-192.png"',
    );
    expect(html).toContain('href="http://localhost:3000/dashboard"');
  });
});
