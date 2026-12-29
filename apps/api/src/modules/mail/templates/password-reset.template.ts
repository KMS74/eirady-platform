import type { SupportedLocale } from '@eirady/shared';
import { escapeHtml, renderBrandedEmailShell } from './email-layout.js';
import type { RenderedEmailContent } from './verification-email.template.js';

export interface PasswordResetEmailTemplateInput {
  fullName: string;
  resetUrl: string;
  locale: SupportedLocale;
  expiresInMinutes: number;
}

export function buildPasswordResetEmail(
  input: PasswordResetEmailTemplateInput,
): RenderedEmailContent {
  const isArabic = input.locale === 'ar';
  const displayName =
    input.fullName.trim() || (isArabic ? 'عميلنا العزيز' : 'there');
  const safeUrl = escapeHtml(input.resetUrl);
  const minutes = Math.max(1, Math.round(input.expiresInMinutes));

  if (isArabic) {
    const subject = 'إعادة تعيين كلمة المرور — منصة إيرادي';
    const html = renderBrandedEmailShell({
      locale: 'ar',
      subject,
      greeting: `مرحباً ${displayName}،`,
      paragraphsHtml: [
        'تلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بحسابك على منصة إيرادي. اضغط على الزر التالي لاختيار كلمة مرور جديدة:',
      ],
      ctaLabel: 'إعادة تعيين كلمة المرور',
      ctaUrl: input.resetUrl,
      extraAfterCtaHtml: `<p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#475569;">صلاحية هذا الرابط ${minutes} دقيقة، ويُستخدم لمرة واحدة فقط. إذا لم ينجح الزر، يمكنك نسخ الرابط التالي ولصقه في المتصفح:</p>
<p dir="ltr" style="margin:0 0 20px;padding:10px 12px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;word-break:break-all;color:#0f172a;text-align:left;">${safeUrl}</p>`,
      footerNote:
        'إذا لم تطلب إعادة تعيين كلمة المرور، يمكنك تجاهل هذه الرسالة ولن يتغير أي شيء في حسابك.',
    });

    const text = [
      `مرحباً ${displayName}،`,
      '',
      'تلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بحسابك على منصة إيرادي. استخدم الرابط التالي لاختيار كلمة مرور جديدة:',
      input.resetUrl,
      '',
      `صلاحية الرابط: ${minutes} دقيقة (للاستخدام مرة واحدة فقط).`,
      'إذا لم تطلب إعادة تعيين كلمة المرور، يمكنك تجاهل هذه الرسالة بأمان.',
    ].join('\n');

    return { subject, html, text };
  }

  const subject = 'Reset your password — Eirady';
  const html = renderBrandedEmailShell({
    locale: 'en',
    subject,
    greeting: `Hello ${displayName},`,
    paragraphsHtml: [
      'We received a request to reset the password for your Eirady account. Click the button below to choose a new password:',
    ],
    ctaLabel: 'Reset Password',
    ctaUrl: input.resetUrl,
    extraAfterCtaHtml: `<p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#475569;">This single-use link expires in ${minutes} minutes. If the button does not work, copy and paste this link into your browser:</p>
<p style="margin:0 0 20px;padding:10px 12px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:12px;word-break:break-all;color:#0f172a;">${safeUrl}</p>`,
    footerNote:
      'If you did not request a password reset, you can safely ignore this message and your password will remain unchanged.',
  });

  const text = [
    `Hello ${displayName},`,
    '',
    'We received a request to reset the password for your Eirady account. Use the link below to set a new password:',
    input.resetUrl,
    '',
    `This single-use link expires in ${minutes} minutes.`,
    'If you did not request this change, you can safely ignore this email.',
  ].join('\n');

  return { subject, html, text };
}
