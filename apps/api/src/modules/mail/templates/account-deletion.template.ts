import type { SupportedLocale } from '@eirady/shared';
import { escapeHtml, renderBrandedEmailShell } from './email-layout.js';
import type { RenderedEmailContent } from './verification-email.template.js';

export interface AccountDeletionEmailInput {
  fullName: string;
  locale: SupportedLocale;
  privacySettingsUrl: string;
  scheduledForDate?: string;
  canceled: boolean;
}

export function buildAccountDeletionEmail(
  input: AccountDeletionEmailInput,
): RenderedEmailContent {
  const isArabic = input.locale === 'ar';
  const displayName =
    input.fullName.trim() || (isArabic ? 'عميلنا العزيز' : 'there');
  const dateLabel = escapeHtml(input.scheduledForDate ?? '');

  if (input.canceled) {
    if (isArabic) {
      const subject = 'تم إلغاء طلب حذف حسابك — منصة إيرادي';
      const paragraphsHtml = [
        'تم إلغاء طلب حذف حسابك على منصة إيرادي بنجاح. عاد حسابك وجميع بياناتك العقارية والمالية للعمل بشكل طبيعي.',
      ];
      return {
        subject,
        html: renderBrandedEmailShell({
          locale: 'ar',
          subject,
          greeting: `مرحباً ${displayName}،`,
          paragraphsHtml,
          ctaLabel: 'العودة إلى لوحة التحكم',
          ctaUrl: input.privacySettingsUrl,
          footerNote: 'سعداء باستمرارك معنا في منصة إيرادي.',
        }),
        text: [
          `مرحباً ${displayName}،`,
          '',
          'تم إلغاء طلب حذف حسابك وعاد الحساب للعمل بشكل طبيعي.',
          input.privacySettingsUrl,
        ].join('\n'),
      };
    }

    const subject = 'Account deletion canceled — Eirady';
    const paragraphsHtml = [
      'Your scheduled account deletion request has been canceled. Your Eirady account and all property and financial records remain active.',
    ];
    return {
      subject,
      html: renderBrandedEmailShell({
        locale: 'en',
        subject,
        greeting: `Hello ${displayName},`,
        paragraphsHtml,
        ctaLabel: 'Open Eirady Settings',
        ctaUrl: input.privacySettingsUrl,
        footerNote: 'Glad to have you stay with Eirady.',
      }),
      text: [
        `Hello ${displayName},`,
        '',
        'Your scheduled account deletion has been canceled. Your account remains active.',
        input.privacySettingsUrl,
      ].join('\n'),
    };
  }

  if (isArabic) {
    const subject = 'تأكيد جدولة حذف حسابك (مهلة 14 يوماً) — منصة إيرادي';
    const paragraphsHtml = [
      `تم تسجيل طلب حذف حسابك على منصة إيرادي، وسيتم الحذف النهائي بتاريخ <strong>${dateLabel}</strong>.`,
      'خلال مهلة الـ 14 يوماً يمكنك تسجيل الدخول وتصدير بياناتك أو إلغاء طلب الحذف في أي وقت. بعد الحذف النهائي تُحذف جميع العقارات والعقود والمدفوعات والمرفقات، بينما يُحتفظ بسجلات الفواتير الضريبية مجهولة الهوية وفقاً للقانون المصري.',
    ];
    return {
      subject,
      html: renderBrandedEmailShell({
        locale: 'ar',
        subject,
        greeting: `مرحباً ${displayName}،`,
        paragraphsHtml,
        ctaLabel: 'إلغاء طلب الحذف',
        ctaUrl: input.privacySettingsUrl,
        footerNote:
          'إذا لم تطلب حذف حسابك، قم بإلغاء الطلب وتغيير كلمة المرور فوراً.',
      }),
      text: [
        `مرحباً ${displayName}،`,
        '',
        `تمت جدولة حذف حسابك النهائي بتاريخ ${input.scheduledForDate ?? ''}.`,
        `لإلغاء الطلب خلال 14 يوماً: ${input.privacySettingsUrl}`,
      ].join('\n'),
    };
  }

  const subject = 'Account deletion scheduled (14-day grace period) — Eirady';
  const paragraphsHtml = [
    `We received your request to delete your Eirady account. Permanent deletion is scheduled for <strong>${dateLabel}</strong>.`,
    'During this 14-day grace period, you can still sign in, export your data, or cancel the deletion anytime. After permanent deletion, all properties, leases, payments, and uploaded attachments are removed, while issued billing invoices are anonymized for statutory tax retention.',
  ];
  return {
    subject,
    html: renderBrandedEmailShell({
      locale: 'en',
      subject,
      greeting: `Hello ${displayName},`,
      paragraphsHtml,
      ctaLabel: 'Cancel Account Deletion',
      ctaUrl: input.privacySettingsUrl,
      footerNote:
        'If you did not request this, cancel the deletion and change your password immediately.',
    }),
    text: [
      `Hello ${displayName},`,
      '',
      `Your account is scheduled for permanent deletion on ${input.scheduledForDate ?? ''}.`,
      `Cancel within 14 days: ${input.privacySettingsUrl}`,
    ].join('\n'),
  };
}
