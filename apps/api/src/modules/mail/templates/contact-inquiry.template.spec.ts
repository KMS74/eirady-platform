import { ContactInquiryTopic, ContactPortfolioSize } from '@eirady/shared';
import {
  buildContactConfirmationEmail,
  buildContactOwnerNotificationEmail,
} from './contact-inquiry.template.js';

describe('contact-inquiry email templates', () => {
  it('escapes HTML payloads in owner notification emails', () => {
    const rendered = buildContactOwnerNotificationEmail({
      referenceCode: 'IRD-2026-AB12CD',
      fullName: 'Ahmed <script>alert(1)</script>',
      email: 'ahmed@example.com',
      phone: '+201001234567',
      topic: ContactInquiryTopic.SALES_DEMO,
      portfolioSize: ContactPortfolioSize.UNITS_16_50,
      subject: 'Demo <b>request</b>',
      message: 'Line 1\n<img src=x onerror=alert(1)>',
      locale: 'ar',
      appUrl: 'https://eirady.example.com',
    });

    expect(rendered.subject).toContain('IRD-2026-AB12CD');
    expect(rendered.html).not.toContain('<script>');
    expect(rendered.html).toContain('&lt;script&gt;');
    expect(rendered.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(rendered.html).toContain('16–50 units');
    expect(rendered.text).toContain('ahmed@example.com');
  });

  it('renders localized Arabic RTL confirmation email', () => {
    const rendered = buildContactConfirmationEmail({
      referenceCode: 'IRD-2026-ZZ99AA',
      fullName: 'سارة محمود',
      topic: ContactInquiryTopic.BILLING_SUPPORT,
      subject: 'استفسار عن الباقة السنوية',
      locale: 'ar',
      contactUrl: 'https://eirady.example.com/contact',
      faqUrl: 'https://eirady.example.com/faq',
    });

    expect(rendered.subject).toContain('IRD-2026-ZZ99AA');
    expect(rendered.html).toContain('dir="rtl"');
    expect(rendered.html).toContain('الباقات والفوترة والاشتراكات');
    expect(rendered.text).toContain('IRD-2026-ZZ99AA');
  });

  it('renders localized English LTR confirmation email', () => {
    const rendered = buildContactConfirmationEmail({
      referenceCode: 'IRD-2026-EN01BB',
      fullName: 'Omar Hassan',
      topic: ContactInquiryTopic.GENERAL,
      subject: 'Question about reports',
      locale: 'en',
      contactUrl: 'https://eirady.example.com/contact',
      faqUrl: 'https://eirady.example.com/faq',
    });

    expect(rendered.subject).toContain('IRD-2026-EN01BB');
    expect(rendered.html).toContain('dir="ltr"');
    expect(rendered.html).toContain('Browse FAQs');
  });
});
