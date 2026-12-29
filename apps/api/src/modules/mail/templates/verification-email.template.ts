import type { SupportedLocale } from '@eirady/shared';
import { escapeHtml, renderBrandedEmailShell } from './email-layout.js';

export interface VerificationEmailTemplateInput {
  fullName: string;
  verificationUrl: string;
  locale: SupportedLocale;
  expiresInHours: number;
}

export interface RenderedEmailContent {
  subject: string;
  html: string;
  text: string;
}

export function buildVerificationEmail(
  input: VerificationEmailTemplateInput,
): RenderedEmailContent {
  const isArabic = input.locale === 'ar';
  const displayName =
    input.fullName.trim() || (isArabic ? 'عميلنا العزيز' : 'there');
  const safeUrl = escapeHtml(input.verificationUrl);
  const hours = Math.max(1, Math.round(input.expiresInHours));

  if (isArabic) {
    const subject = 'تأكيد بريدك الإلكتروني — منصة إيرادي';
    const html = renderBrandedEmailShell({
      locale: 'ar',
      subject,
      greeting: `مرحباً ${displayName}،`,
      paragraphsHtml: [
        'شكراً لتسجيلك في منصة إيرادي. لتفعيل حسابك وبدء الفترة التجريبية المجانية للباقة الاحترافية (14 يوماً)، يرجى تأكيد بريدك الإلكتروني عبر الزر التالي:',
      ],
      ctaLabel: 'تأكيد البريد الإلكتروني',
      ctaUrl: input.verificationUrl,
      extraAfterCtaHtml: `<p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#475569;">صلاحية هذا الرابط ${hours} ساعة، ويُستخدم لمرة واحدة فقط. إذا لم ينجح الزر، يمكنك نسخ الرابط التالي ولصقه في المتصفح:</p>
<p dir="ltr" style="margin:0 0 20px;padding:10px 12px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;word-break:break-all;color:#0f172a;text-align:left;">${safeUrl}</p>`,
      footerNote: 'إذا لم تقم بإنشاء هذا الحساب، يمكنك تجاهل هذه الرسالة بأمان.',
    });

    const text = [
      `مرحباً ${displayName}،`,
      '',
      'شكراً لتسجيلك في منصة إيرادي. لتفعيل حسابك، يرجى تأكيد بريدك الإلكتروني عبر الرابط التالي:',
      input.verificationUrl,
      '',
      `صلاحية الرابط: ${hours} ساعة (للاستخدام مرة واحدة فقط).`,
      'إذا لم تقم بإنشاء هذا الحساب، يمكنك تجاهل هذه الرسالة.',
    ].join('\n');

    return { subject, html, text };
  }

  const subject = 'Verify your email address — Eirady';
  const html = renderBrandedEmailShell({
    locale: 'en',
    subject,
    greeting: `Hello ${displayName},`,
    paragraphsHtml: [
      'Thanks for creating an Eirady account. Please verify your email address below to activate your account and begin your 14-day Pro free trial:',
    ],
    ctaLabel: 'Verify Email Address',
    ctaUrl: input.verificationUrl,
    extraAfterCtaHtml: `<p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#475569;">This single-use link expires in ${hours} hours. If the button does not work, copy and paste this link into your browser:</p>
<p style="margin:0 0 20px;padding:10px 12px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;word-break:break-all;color:#0f172a;">${safeUrl}</p>`,
    footerNote: 'If you did not create this account, you can safely ignore this message.',
  });

  const text = [
    `Hello ${displayName},`,
    '',
    'Thanks for creating an Eirady account. Verify your email address using the link below:',
    input.verificationUrl,
    '',
    `This single-use link expires in ${hours} hours.`,
    'If you did not create this account, you can safely ignore this email.',
  ].join('\n');

  return { subject, html, text };
}
