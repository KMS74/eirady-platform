import type { SupportedLocale } from '@eirady/shared';
import { renderBrandedEmailShell } from './email-layout.js';
import type { RenderedEmailContent } from './verification-email.template.js';

export interface WelcomeEmailTemplateInput {
  fullName: string;
  dashboardUrl: string;
  locale: SupportedLocale;
  trialDays: number;
}

export function buildWelcomeEmail(
  input: WelcomeEmailTemplateInput,
): RenderedEmailContent {
  const isArabic = input.locale === 'ar';
  const displayName =
    input.fullName.trim() || (isArabic ? 'عميلنا العزيز' : 'there');

  if (isArabic) {
    const subject = 'مرحباً بك في إيرادي — تم تفعيل حسابك بنجاح';
    const html = renderBrandedEmailShell({
      locale: 'ar',
      subject,
      greeting: `أهلاً بك ${displayName} في إيرادي،`,
      paragraphsHtml: [
        `تم تأكيد بريدك الإلكتروني بنجاح وتفعيل فترتك التجريبية المجانية للباقة الاحترافية لمدة ${input.trialDays} يوماً.`,
        'يمكنك الآن البدء في خطواتك الأولى: إضافة عقاراتك ووحداتك الإيجارية، تسجيل عقود الإيجار والمستأجرين، ومتابعة جدول الاستحقاقات والتحصيل والتدفق النقدي بدقة.',
      ],
      ctaLabel: 'فتح لوحة التحكم المالية',
      ctaUrl: input.dashboardUrl,
      footerNote:
        'تمنياتنا لك بتجربة موفقة في إدارة أملاكك الإيجارية عبر منصة إيرادي.',
    });

    const text = [
      `أهلاً بك ${displayName} في إيرادي،`,
      '',
      `تم تأكيد بريدك الإلكتروني بنجاح وتفعيل فترتك التجريبية المجانية للباقة الاحترافية لمدة ${input.trialDays} يوماً.`,
      'يمكنك الآن البدء بإضافة عقاراتك ووحداتك وعقود الإيجار ومتابعة التحصيل والتقارير المالية.',
      '',
      `افتح لوحة التحكم: ${input.dashboardUrl}`,
    ].join('\n');

    return { subject, html, text };
  }

  const subject = 'Welcome to Eirady — Your account is now active';
  const html = renderBrandedEmailShell({
    locale: 'en',
    subject,
    greeting: `Welcome to Eirady, ${displayName}!`,
    paragraphsHtml: [
      `Your email address has been verified and your ${input.trialDays}-day Pro free trial is now active.`,
      'You are ready to add your properties and units, register tenants and active leases, and track rent schedules, collections, expenses, and cash flow in one place.',
    ],
    ctaLabel: 'Open Financial Dashboard',
    ctaUrl: input.dashboardUrl,
    footerNote:
      'Thank you for choosing Eirady for your rental property financial management.',
  });

  const text = [
    `Welcome to Eirady, ${displayName}!`,
    '',
    `Your email address has been verified and your ${input.trialDays}-day Pro free trial is now active.`,
    'You can now add properties and units, create leases, and track rent collections and cash flow.',
    '',
    `Open your dashboard: ${input.dashboardUrl}`,
  ].join('\n');

  return { subject, html, text };
}
