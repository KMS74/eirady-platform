import { PlanCode, type SupportedLocale } from '@eirady/shared';
import { escapeHtml, renderBrandedEmailShell } from './email-layout.js';
import type { RenderedEmailContent } from './verification-email.template.js';

export type LifecycleEmailKind =
  | 'TRIAL_ENDING_3D'
  | 'TRIAL_ENDING_1D'
  | 'TRIAL_ENDED'
  | 'RENEWAL_7D'
  | 'RENEWAL_3D'
  | 'RENEWAL_1D'
  | 'GRACE_STARTED'
  | 'DOWNGRADED_TO_FREE'
  | 'PAYMENT_RECEIPT';

export interface BillingLifecycleEmailInput {
  kind: LifecycleEmailKind;
  fullName: string;
  locale: SupportedLocale;
  billingUrl: string;
  invoiceUrl?: string;
  plan?: PlanCode;
  invoiceNumber?: string;
  amountEgp?: string;
  periodEndDate?: string;
  graceDays?: number;
}

const PLAN_NAMES: Record<PlanCode, { ar: string; en: string }> = {
  FREE: { ar: 'المجانية', en: 'Free' },
  STARTER: { ar: 'الأساسية (Starter)', en: 'Starter' },
  PRO: { ar: 'الاحترافية (Pro)', en: 'Pro' },
  BUSINESS: { ar: 'الأعمال (Business)', en: 'Business' },
};

export function buildBillingLifecycleEmail(
  input: BillingLifecycleEmailInput,
): RenderedEmailContent {
  const isArabic = input.locale === 'ar';
  const displayName =
    input.fullName.trim() || (isArabic ? 'عميلنا العزيز' : 'there');
  const planName = input.plan
    ? PLAN_NAMES[input.plan][isArabic ? 'ar' : 'en']
    : isArabic
      ? 'المدفوعة'
      : 'paid';
  const graceDays = input.graceDays ?? 3;

  switch (input.kind) {
    case 'TRIAL_ENDING_3D':
    case 'TRIAL_ENDING_1D': {
      const days = input.kind === 'TRIAL_ENDING_1D' ? 1 : 3;
      if (isArabic) {
        const subject =
          days === 1
            ? 'تنتهي فترتك التجريبية غداً — منصة إيرادي'
            : `متبقي ${days} أيام على انتهاء الفترة التجريبية — منصة إيرادي`;
        const paragraphsHtml = [
          days === 1
            ? 'تنتهي فترتك التجريبية المجانية للباقة الاحترافية (Pro) غداً.'
            : `يتبقى ${days} أيام فقط على انتهاء فترتك التجريبية المجانية للباقة الاحترافية (Pro).`,
          'عند انتهاء التجربة دون اشتراك، سينتقل حسابك تلقائياً إلى الباقة المجانية (عقار واحد، 3 وحدات، 200 ميجابايت) مع الحفاظ الكامل على كافة سجلاتك المالية وعقودك الحالية.',
        ];
        return {
          subject,
          html: renderBrandedEmailShell({
            locale: 'ar',
            subject,
            greeting: `مرحباً ${displayName}،`,
            paragraphsHtml,
            ctaLabel: 'اختيار باقتك الآن',
            ctaUrl: input.billingUrl,
            footerNote:
              'يمكنك الترقية في أي وقت عبر البطاقات البنكية أو المحافظ الإلكترونية أو فوري.',
          }),
          text: [
            `مرحباً ${displayName}،`,
            '',
            ...paragraphsHtml,
            '',
            `إدارة الاشتراك: ${input.billingUrl}`,
          ].join('\n'),
        };
      }

      const subject =
        days === 1
          ? 'Your Pro trial ends tomorrow — Eirady'
          : `${days} days left in your Pro trial — Eirady`;
      const paragraphsHtml = [
        days === 1
          ? 'Your 14-day Pro free trial on Eirady ends tomorrow.'
          : `You have ${days} days left in your 14-day Pro free trial on Eirady.`,
        'If you do not upgrade before it ends, your account moves automatically to the Free plan (1 property, 3 active units, 200 MB storage) while keeping all your existing records readable and active.',
      ];
      return {
        subject,
        html: renderBrandedEmailShell({
          locale: 'en',
          subject,
          greeting: `Hello ${displayName},`,
          paragraphsHtml,
          ctaLabel: 'Choose Your Plan',
          ctaUrl: input.billingUrl,
          footerNote:
            'Pay anytime via Card, Mobile Wallet, or Fawry from your Billing settings.',
        }),
        text: [
          `Hello ${displayName},`,
          '',
          ...paragraphsHtml,
          '',
          `Manage billing: ${input.billingUrl}`,
        ].join('\n'),
      };
    }

    case 'TRIAL_ENDED':
    case 'DOWNGRADED_TO_FREE': {
      const isTrial = input.kind === 'TRIAL_ENDED';
      if (isArabic) {
        const subject = isTrial
          ? 'انتهت الفترة التجريبية — تم التحويل إلى الباقة المجانية'
          : `انتهت فترة باقة ${planName} — تم التحويل إلى الباقة المجانية`;
        const paragraphsHtml = [
          isTrial
            ? 'انتهت فترتك التجريبية للباقة الاحترافية وتم تحويل حسابك إلى الباقة المجانية.'
            : `انتهت فترة اشتراكك في باقة ${planName} وتم تحويل حسابك إلى الباقة المجانية.`,
          '<strong>بياناتك آمنة ولن يُحذف أي سجل:</strong> يمكنك الاستمرار في استعراض كافة العقارات والعقود وتسجيل مدفوعات الإيجار والمصروفات على عقودك النشطة الحالية وتصدير بياناتك.',
          '<strong>ما يتوقف مؤقتاً إذا تجاوزت حد المجانية:</strong> إضافة عقارات أو وحدات جديدة، أو إنشاء/تفعيل عقود جديدة، أو تصدير تقارير Excel — حتى تقوم بالترقية أو أرشفة الوحدات الزائدة لتعود ضمن حد الباقة المجانية (عقار واحد و3 وحدات نشطة).',
        ];
        return {
          subject,
          html: renderBrandedEmailShell({
            locale: 'ar',
            subject,
            greeting: `مرحباً ${displayName}،`,
            paragraphsHtml,
            ctaLabel: 'الترقية واستعادة كامل المزايا',
            ctaUrl: input.billingUrl,
            footerNote:
              'نحن لا نغلق حسابك أبداً أمام بياناتك المالية — يمكنك الترقية في أي وقت.',
          }),
          text: [
            `مرحباً ${displayName}،`,
            '',
            isTrial
              ? 'انتهت فترتك التجريبية وتم تحويل حسابك إلى الباقة المجانية.'
              : `انتهت فترة باقة ${planName} وتم تحويل حسابك إلى الباقة المجانية.`,
            'بياناتك آمنة ولن يُحذف أي سجل، ويستمر تحصيل الإيجار وتسجيل المصروفات على عقودك الحالية.',
            `الترقية في أي وقت: ${input.billingUrl}`,
          ].join('\n'),
        };
      }

      const subject = isTrial
        ? 'Your Pro trial has ended — moved to Free plan'
        : `Your ${planName} plan ended — moved to Free plan`;
      const paragraphsHtml = [
        isTrial
          ? 'Your 14-day Pro trial has ended and your account is now on the Free plan.'
          : `Your ${planName} billing period has ended and your account is now on the Free plan.`,
        '<strong>Your financial records stay safe and accessible:</strong> you can continue viewing all properties and leases, recording rent payments and expenses on existing active leases, and exporting your data.',
        '<strong>What pauses if you exceed Free limits:</strong> creating new properties, units, or leases, and Excel report exports pause until you upgrade or archive extra items to fit within 1 active property and 3 active units.',
      ];
      return {
        subject,
        html: renderBrandedEmailShell({
          locale: 'en',
          subject,
          greeting: `Hello ${displayName},`,
          paragraphsHtml,
          ctaLabel: 'Upgrade Anytime',
          ctaUrl: input.billingUrl,
          footerNote:
            'Eirady never locks you out of your financial ledger.',
        }),
        text: [
          `Hello ${displayName},`,
          '',
          isTrial
            ? 'Your Pro trial has ended and your account is now on the Free plan.'
            : `Your ${planName} plan has ended and your account is now on the Free plan.`,
          'All existing financial records remain readable and recording payments/expenses on existing leases continues to work.',
          `Upgrade anytime: ${input.billingUrl}`,
        ].join('\n'),
      };
    }

    case 'RENEWAL_7D':
    case 'RENEWAL_3D':
    case 'RENEWAL_1D': {
      const days =
        input.kind === 'RENEWAL_1D' ? 1 : input.kind === 'RENEWAL_3D' ? 3 : 7;
      if (isArabic) {
        const subject =
          days === 1
            ? `تذكير: تجديد باقة ${planName} مستحق غداً — منصة إيرادي`
            : `تذكير: متبقي ${days} أيام على تجديد باقة ${planName}`;
        const paragraphsHtml = [
          days === 1
            ? `تنتهي فترتك الحالية في باقة ${planName} غداً${input.periodEndDate ? ` (${escapeHtml(input.periodEndDate)})` : ''}.`
            : `يتبقى ${days} أيام على انتهاء فترتك الحالية في باقة ${planName}${input.periodEndDate ? ` (${escapeHtml(input.periodEndDate)})` : ''}.`,
          'جدّد اشتراكك مبكراً الآن وستُضاف المدة الجديدة كاملة فوق تاريخ انتهاء فترتك الحالية دون خسارة أي يوم.',
        ];
        return {
          subject,
          html: renderBrandedEmailShell({
            locale: 'ar',
            subject,
            greeting: `مرحباً ${displayName}،`,
            paragraphsHtml,
            ctaLabel: 'تجديد الاشتراك الآن',
            ctaUrl: input.billingUrl,
            footerNote:
              'الاشتراكات مسبقة الدفع بدون خصم تلقائي مفاجئ — أنت تتحكم دائماً بالتجديد.',
          }),
          text: [
            `مرحباً ${displayName}،`,
            '',
            `يتبقى ${days} أيام على تجديد باقة ${planName}.`,
            'التجديد المبكر يضيف المدة الجديدة فوق تاريخ انتهاء فترتك الحالية دون خسارة أي يوم.',
            `تجديد الآن: ${input.billingUrl}`,
          ].join('\n'),
        };
      }

      const subject =
        days === 1
          ? `Reminder: Your ${planName} plan renews tomorrow — Eirady`
          : `Reminder: ${days} days until your ${planName} plan ends`;
      const paragraphsHtml = [
        days === 1
          ? `Your current ${planName} billing period ends tomorrow${input.periodEndDate ? ` (${escapeHtml(input.periodEndDate)})` : ''}.`
          : `You have ${days} days left in your current ${planName} billing period${input.periodEndDate ? ` (${escapeHtml(input.periodEndDate)})` : ''}.`,
        'Renew early from Billing settings — your new period stacks on top of your current expiry date with zero lost days.',
      ];
      return {
        subject,
        html: renderBrandedEmailShell({
          locale: 'en',
          subject,
          greeting: `Hello ${displayName},`,
          paragraphsHtml,
          ctaLabel: 'Renew Subscription',
          ctaUrl: input.billingUrl,
          footerNote:
            'Prepaid billing with no surprise auto-charges — renew via Card, Wallet, or Fawry.',
        }),
        text: [
          `Hello ${displayName},`,
          '',
          `${days} days left in your ${planName} period. Renew early with zero lost days.`,
          `Renew now: ${input.billingUrl}`,
        ].join('\n'),
      };
    }

    case 'GRACE_STARTED': {
      if (isArabic) {
        const subject = `تنبيه عاجل: بدأت مهلة السماح (${graceDays} أيام) لتجديد باقة ${planName}`;
        const paragraphsHtml = [
          `انتهت الفترة المدفوعة لباقة ${planName}، وحسابك الآن في مهلة سماح مدتها ${graceDays} أيام تبقى خلالها جميع مزاياك نشطة.`,
          'يرجى التجديد قبل انتهاء المهلة لتجنب تطبيق حدود الباقة المجانية على إضافة وحدات أو عقود جديدة.',
        ];
        return {
          subject,
          html: renderBrandedEmailShell({
            locale: 'ar',
            subject,
            greeting: `مرحباً ${displayName}،`,
            paragraphsHtml,
            ctaLabel: 'جدّد الاشتراك الآن',
            ctaUrl: input.billingUrl,
            footerNote:
              'بياناتك وسجلاتك المالية محفوظة دائماً حتى لو انتهت المهلة.',
          }),
          text: [
            `مرحباً ${displayName}،`,
            '',
            `انتهت فترة باقة ${planName} وبدأت مهلة سماح ${graceDays} أيام.`,
            `جدّد الآن: ${input.billingUrl}`,
          ].join('\n'),
        };
      }

      const subject = `Action required: ${graceDays}-day renewal grace period started — Eirady`;
      const paragraphsHtml = [
        `Your ${planName} billing period has ended. Your account is now in a ${graceDays}-day grace window where all paid features remain active.`,
        'Renew before the grace period expires to avoid Free-tier creation limits.',
      ];
      return {
        subject,
        html: renderBrandedEmailShell({
          locale: 'en',
          subject,
          greeting: `Hello ${displayName},`,
          paragraphsHtml,
          ctaLabel: 'Renew Now',
          ctaUrl: input.billingUrl,
          footerNote:
            'Your existing financial records remain safe even after the grace window.',
        }),
        text: [
          `Hello ${displayName},`,
          '',
          `Your ${planName} billing period ended. You have ${graceDays} days in grace to renew.`,
          `Renew now: ${input.billingUrl}`,
        ].join('\n'),
      };
    }

    case 'PAYMENT_RECEIPT': {
      const inv = escapeHtml(input.invoiceNumber ?? '');
      const amount = escapeHtml(input.amountEgp ?? '0.00');
      const endDate = escapeHtml(input.periodEndDate ?? '');
      const ctaUrl = input.invoiceUrl || input.billingUrl;

      if (isArabic) {
        const subject = `إيصال الدفع للفاتورة ${input.invoiceNumber ?? ''} — منصة إيرادي`;
        const paragraphsHtml = [
          `شكراً لك! تم استلام دفعتك بنجاح وتفعيل باقة <strong>${escapeHtml(planName)}</strong>.`,
          `رقم الفاتورة: <strong>${inv}</strong><br/>المبلغ المدفوع: <strong>${amount} ج.م</strong>${endDate ? `<br/>ساري حتى: <strong>${endDate}</strong>` : ''}`,
        ];
        return {
          subject,
          html: renderBrandedEmailShell({
            locale: 'ar',
            subject,
            greeting: `مرحباً ${displayName}،`,
            paragraphsHtml,
            ctaLabel: 'عرض وطباعة الفاتورة',
            ctaUrl,
            footerNote:
              'يمكنك تحميل وطباعة جميع فواتيرك في أي وقت من إعدادات الاشتراك والفوترة.',
          }),
          text: [
            `مرحباً ${displayName}،`,
            '',
            `تم استلام دفعتك وتفعيل باقة ${planName}.`,
            `رقم الفاتورة: ${input.invoiceNumber ?? ''}`,
            `المبلغ: ${input.amountEgp ?? '0.00'} ج.م`,
            ...(input.periodEndDate ? [`ساري حتى: ${input.periodEndDate}`] : []),
            `عرض الفاتورة: ${ctaUrl}`,
          ].join('\n'),
        };
      }

      const subject = `Payment receipt for invoice ${input.invoiceNumber ?? ''} — Eirady`;
      const paragraphsHtml = [
        `Thank you! Your payment has been confirmed and your <strong>${escapeHtml(planName)}</strong> plan is now active.`,
        `Invoice number: <strong>${inv}</strong><br/>Amount paid: <strong>${amount} EGP</strong>${endDate ? `<br/>Active until: <strong>${endDate}</strong>` : ''}`,
      ];
      return {
        subject,
        html: renderBrandedEmailShell({
          locale: 'en',
          subject,
          greeting: `Hello ${displayName},`,
          paragraphsHtml,
          ctaLabel: 'View Printable Invoice',
          ctaUrl,
          footerNote:
            'You can view or print all invoices anytime from Billing settings.',
        }),
        text: [
          `Hello ${displayName},`,
          '',
          `Payment received for your ${planName} plan.`,
          `Invoice: ${input.invoiceNumber ?? ''}`,
          `Amount: ${input.amountEgp ?? '0.00'} EGP`,
          ...(input.periodEndDate ? [`Active until: ${input.periodEndDate}`] : []),
          `View invoice: ${ctaUrl}`,
        ].join('\n'),
      };
    }
  }
}
