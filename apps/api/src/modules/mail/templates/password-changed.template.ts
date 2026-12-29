import type { SupportedLocale } from '@eirady/shared';
import { renderBrandedEmailShell } from './email-layout.js';
import type { RenderedEmailContent } from './verification-email.template.js';

export interface PasswordChangedEmailTemplateInput {
  fullName: string;
  loginUrl: string;
  locale: SupportedLocale;
  viaReset: boolean;
}

export function buildPasswordChangedEmail(
  input: PasswordChangedEmailTemplateInput,
): RenderedEmailContent {
  const isArabic = input.locale === 'ar';
  const displayName =
    input.fullName.trim() || (isArabic ? 'عميلنا العزيز' : 'there');

  if (isArabic) {
    const subject = 'تم تغيير كلمة المرور — منصة إيرادي';
    const detail = input.viaReset
      ? 'تمت إعادة تعيين كلمة المرور الخاصة بحسابك على منصة إيرادي بنجاح، وتم تسجيل الخروج من جميع الجلسات النشطة لحماية حسابك.'
      : 'تم تغيير كلمة المرور الخاصة بحسابك على منصة إيرادي بنجاح، وتم تسجيل الخروج من جميع الأجهزة الأخرى.';

    const html = renderBrandedEmailShell({
      locale: 'ar',
      subject,
      greeting: `مرحباً ${displayName}،`,
      paragraphsHtml: [
        detail,
        'إذا كنت أنت من قام بهذا التغيير، فلا حاجة لأي إجراء إضافي.',
      ],
      ctaLabel: 'تسجيل الدخول إلى حسابك',
      ctaUrl: input.loginUrl,
      footerNote:
        'إذا لم تقم بهذا التغيير، يرجى إعادة تعيين كلمة المرور فوراً والتواصل مع فريق الدعم.',
    });

    const text = [
      `مرحباً ${displayName}،`,
      '',
      detail,
      'إذا كنت أنت من قام بهذا التغيير، فلا حاجة لأي إجراء إضافي.',
      `تسجيل الدخول: ${input.loginUrl}`,
      '',
      'إذا لم تقم بهذا التغيير، يرجى إعادة تعيين كلمة المرور فوراً والتواصل مع فريق الدعم.',
    ].join('\n');

    return { subject, html, text };
  }

  const subject = 'Your password was changed — Eirady';
  const detail = input.viaReset
    ? 'Your Eirady account password was reset successfully, and all active sessions have been signed out for your security.'
    : 'Your Eirady account password was updated successfully, and all other active sessions have been signed out.';

  const html = renderBrandedEmailShell({
    locale: 'en',
    subject,
    greeting: `Hello ${displayName},`,
    paragraphsHtml: [
      detail,
      'If you made this change, no further action is needed.',
    ],
    ctaLabel: 'Sign in to Eirady',
    ctaUrl: input.loginUrl,
    footerNote:
      'If you did not make this change, please reset your password immediately and contact support.',
  });

  const text = [
    `Hello ${displayName},`,
    '',
    detail,
    'If you made this change, no further action is needed.',
    `Sign in: ${input.loginUrl}`,
    '',
    'If you did not make this change, please reset your password immediately and contact support.',
  ].join('\n');

  return { subject, html, text };
}
