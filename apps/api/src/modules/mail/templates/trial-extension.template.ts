import {
  PlanCode,
  SubscriptionStatus,
  type SupportedLocale,
  type TrialExtensionFeatureKey,
  type TrialExtensionPurchaseIntent,
} from '@eirady/shared';
import { escapeHtml, renderBrandedEmailShell } from './email-layout.js';

const FEATURE_LABELS_EN: Record<TrialExtensionFeatureKey, string> = {
  AUTO_ALLOCATION: 'Automatic payment allocation (FIFO)',
  DEPOSIT_ISOLATION: 'Isolated security deposits',
  PDF_WHATSAPP_RECEIPTS: 'PDF & WhatsApp receipts',
  REPORTS_EXCEL: 'Financial reports & Excel export',
  OVERDUE_ALERTS: 'Due & overdue rent alerts',
};

const INTENT_LABELS_EN: Record<TrialExtensionPurchaseIntent, string> = {
  YES_READY: 'Yes, ready to subscribe',
  NEED_MORE_TIME: 'Need more time to test first',
  HAVE_QUESTIONS: 'Have questions about plans / pricing',
};

export interface RenderedTrialExtensionEmail {
  subject: string;
  html: string;
  text: string;
}

export interface TrialExtensionFounderEmailInput {
  referenceCode: string;
  landlordName: string;
  landlordEmail: string;
  contactPhone?: string | null;
  activeProperties: number;
  activeUnits: number;
  currentPlan: PlanCode;
  currentStatus: SubscriptionStatus;
  currentTrialEndsAt?: string | null;
  rating?: number | null;
  favoriteFeatures?: TrialExtensionFeatureKey[];
  improvementFeedback?: string | null;
  purchaseIntent?: TrialExtensionPurchaseIntent | null;
  note?: string | null;
  reviewUrl: string;
}

export interface TrialExtensionDecisionEmailInput {
  referenceCode: string;
  landlordName: string;
  locale: SupportedLocale;
  approved: boolean;
  grantedDays?: number | null;
  grantedTrialEndsAt?: string | null;
  decisionNote?: string | null;
  dashboardUrl: string;
  billingUrl: string;
}

export function buildTrialExtensionFounderEmail(
  input: TrialExtensionFounderEmailInput,
): RenderedTrialExtensionEmail {
  const ref = escapeHtml(input.referenceCode);
  const name = escapeHtml(input.landlordName);
  const email = escapeHtml(input.landlordEmail);
  const phone = input.contactPhone ? escapeHtml(input.contactPhone) : '—';
  const noteHtml = input.note
    ? escapeHtml(input.note).replace(/\n/g, '<br />')
    : '<em>No note provided</em>';
  const trialEnd = input.currentTrialEndsAt
    ? escapeHtml(input.currentTrialEndsAt.slice(0, 10))
    : '—';
  const ratingStars =
    input.rating && input.rating >= 1 && input.rating <= 5
      ? `${'★'.repeat(input.rating)}${'☆'.repeat(5 - input.rating)} (${input.rating}/5)`
      : '—';
  const featuresText =
    input.favoriteFeatures && input.favoriteFeatures.length > 0
      ? input.favoriteFeatures
          .map((key) => FEATURE_LABELS_EN[key] ?? key)
          .join(', ')
      : '—';
  const intentText = input.purchaseIntent
    ? (INTENT_LABELS_EN[input.purchaseIntent] ?? input.purchaseIntent)
    : '—';
  const improvementHtml = input.improvementFeedback
    ? escapeHtml(input.improvementFeedback).replace(/\n/g, '<br />')
    : '<em>Not provided</em>';

  const subject = `[${input.referenceCode}] Trial Extension (${input.rating ? `${input.rating}/5★` : 'New'}) — ${input.landlordName} (${input.activeUnits} units)`;

  const paragraphsHtml = [
    `A landlord submitted feedback and requested a free trial extension during <strong>Paymob Sandbox / Test Mode</strong>.`,
    `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;font-size:13px;line-height:1.7;">
      <strong>Reference:</strong> ${ref}<br />
      <strong>Landlord:</strong> ${name}<br />
      <strong>Email:</strong> ${email}<br />
      <strong>Phone / WhatsApp:</strong> ${phone}<br />
      <strong>Portfolio:</strong> ${input.activeProperties} active properties · ${input.activeUnits} active units<br />
      <strong>Current Subscription:</strong> ${escapeHtml(input.currentPlan)} (${escapeHtml(input.currentStatus)}) · Trial end: ${trialEnd}
    </div>`,
    `<div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:14px 16px;font-size:13px;line-height:1.7;">
      <strong>Rating:</strong> ${escapeHtml(ratingStars)}<br />
      <strong>Purchase Intent:</strong> ${escapeHtml(intentText)}<br />
      <strong>Favorite Features:</strong> ${escapeHtml(featuresText)}<br />
      <strong>What's Missing / Needs Improvement:</strong><br />${improvementHtml}
    </div>`,
    ...(input.note
      ? [
          `<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:12px 16px;font-size:13px;line-height:1.6;">
            <strong>Additional Note:</strong><br />${noteHtml}
          </div>`,
        ]
      : []),
    `Click the button below to review this request and either <strong>Approve (+14 / +30 / +60 days)</strong> or <strong>Decline</strong>. The landlord will automatically receive a branded email and in-app notification with your decision.`,
  ];

  const html = renderBrandedEmailShell({
    locale: 'en',
    subject,
    greeting: 'Hello Founder,',
    paragraphsHtml,
    ctaLabel: 'Review & Decide Request',
    ctaUrl: input.reviewUrl,
    footerNote:
      'This review link is single-use and expires in 14 days. You can reply directly to this email to reach the landlord.',
  });

  const text = [
    `Trial Extension Request (${input.referenceCode})`,
    '',
    `Landlord: ${input.landlordName}`,
    `Email: ${input.landlordEmail}`,
    `Phone / WhatsApp: ${input.contactPhone ?? '—'}`,
    `Portfolio: ${input.activeProperties} active properties, ${input.activeUnits} active units`,
    `Current Subscription: ${input.currentPlan} (${input.currentStatus}), trial end: ${input.currentTrialEndsAt?.slice(0, 10) ?? '—'}`,
    `Rating: ${ratingStars}`,
    `Purchase Intent: ${intentText}`,
    `Favorite Features: ${featuresText}`,
    `Improvement Feedback: ${input.improvementFeedback ?? 'Not provided'}`,
    ...(input.note ? [`Additional Note: ${input.note}`] : []),
    '',
    `Review & Decide: ${input.reviewUrl}`,
  ].join('\n');

  return { subject, html, text };
}

export function buildTrialExtensionDecisionEmail(
  input: TrialExtensionDecisionEmailInput,
): RenderedTrialExtensionEmail {
  const isArabic = input.locale === 'ar';
  const name = escapeHtml(input.landlordName);
  const ref = escapeHtml(input.referenceCode);
  const formattedEndDate = input.grantedTrialEndsAt
    ? escapeHtml(input.grantedTrialEndsAt.slice(0, 10))
    : '';
  const noteBlockHtml = input.decisionNote
    ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;font-size:13px;line-height:1.6;">
        <strong>${isArabic ? 'رسالة من فريق إيرادي:' : 'Note from the Eirady team:'}</strong><br />
        ${escapeHtml(input.decisionNote).replace(/\n/g, '<br />')}
      </div>`
    : null;

  if (input.approved) {
    const days = input.grantedDays ?? 14;
    if (isArabic) {
      const subject = `تمت الموافقة على تمديد فترتك التجريبية لمدة ${days} يوماً — منصة إيرادي`;
      const paragraphsHtml = [
        `يسعدنا إبلاغك بأنه تمت الموافقة على طلبك رقم <strong>${ref}</strong> وتم تمديد فترتك التجريبية المجانية للباقة الاحترافية (Pro) لمدة <strong>${days} يوماً</strong>.`,
        formattedEndDate
          ? `تاريخ انتهاء فترتك التجريبية الجديد هو <strong>${formattedEndDate}</strong>. يمكنك متابعة إدارة عقاراتك ووحداتك وإصدار الإيصالات وتقارير Excel بكامل المزايا.`
          : `يمكنك متابعة إدارة عقاراتك ووحداتك وإصدار الإيصالات وتقارير Excel بكامل المزايا.`,
        ...(noteBlockHtml ? [noteBlockHtml] : []),
      ];
      return {
        subject,
        html: renderBrandedEmailShell({
          locale: 'ar',
          subject,
          greeting: `مرحباً ${name}،`,
          paragraphsHtml,
          ctaLabel: 'الذهاب إلى لوحة التحكم',
          ctaUrl: input.dashboardUrl,
          footerNote:
            'شكراً لكونك من الملاك الأوائل المشاركين في تجربة منصة إيرادي.',
        }),
        text: [
          `مرحباً ${input.landlordName}،`,
          '',
          `تمت الموافقة على طلبك (${input.referenceCode}) وتمديد الفترة التجريبية للباقة الاحترافية (Pro) لمدة ${days} يوماً.`,
          formattedEndDate ? `تاريخ الانتهاء الجديد: ${formattedEndDate}` : '',
          input.decisionNote ? `رسالة الفريق: ${input.decisionNote}` : '',
          '',
          `لوحة التحكم: ${input.dashboardUrl}`,
        ]
          .filter(Boolean)
          .join('\n'),
      };
    }

    const subject = `Your Eirady Pro trial has been extended by ${days} days`;
    const paragraphsHtml = [
      `Great news — your trial extension request (<strong>${ref}</strong>) has been approved, and your <strong>Pro</strong> trial has been extended by <strong>${days} days</strong>.`,
      formattedEndDate
        ? `Your new trial end date is <strong>${formattedEndDate}</strong>. All Pro features, reports, and unit limits are active right away.`
        : `All Pro features, reports, and unit limits are active right away.`,
      ...(noteBlockHtml ? [noteBlockHtml] : []),
    ];
    return {
      subject,
      html: renderBrandedEmailShell({
        locale: 'en',
        subject,
        greeting: `Hello ${name},`,
        paragraphsHtml,
        ctaLabel: 'Open Dashboard',
        ctaUrl: input.dashboardUrl,
        footerNote:
          'Thank you for being an early-access landlord on Eirady.',
      }),
      text: [
        `Hello ${input.landlordName},`,
        '',
        `Your trial extension request (${input.referenceCode}) has been approved for ${days} days.`,
        formattedEndDate ? `New trial end date: ${formattedEndDate}` : '',
        input.decisionNote ? `Note from team: ${input.decisionNote}` : '',
        '',
        `Open Dashboard: ${input.dashboardUrl}`,
      ]
        .filter(Boolean)
        .join('\n'),
    };
  }

  // Declined
  if (isArabic) {
    const subject = `تحديث بخصوص طلب تمديد الفترة التجريبية (${input.referenceCode}) — منصة إيرادي`;
    const paragraphsHtml = [
      `شكراً لتواصلك معنا بخصوص طلب تمديد الفترة التجريبية رقم <strong>${ref}</strong>. نعتذر عن عدم تمكننا من الموافقة على التمديد في الوقت الحالي.`,
      ...(noteBlockHtml ? [noteBlockHtml] : []),
      '<strong>بياناتك آمنة بالكامل:</strong> يمكنك الاستمرار مجاناً على الباقة المجانية (عقار واحد وحتى 3 وحدات نشطة) مع الاحتفاظ بجميع سجلاتك المالية وعقودك الحالية، أو الترقية في أي وقت عند تفعيل الدفع.',
    ];
    return {
      subject,
      html: renderBrandedEmailShell({
        locale: 'ar',
        subject,
        greeting: `مرحباً ${name}،`,
        paragraphsHtml,
        ctaLabel: 'عرض إعدادات الاشتراك',
        ctaUrl: input.billingUrl,
        footerNote:
          'يسعدنا دائماً الرد على أي استفسار عبر صفحة التواصل معنا.',
      }),
      text: [
        `مرحباً ${input.landlordName}،`,
        '',
        `شكراً لتواصلك بخصوص طلب تمديد الفترة التجريبية (${input.referenceCode}). نعتذر عن عدم تمكننا من الموافقة على التمديد حالياً.`,
        input.decisionNote ? `رسالة الفريق: ${input.decisionNote}` : '',
        'بياناتك آمنة بالكامل ويمكنك الاستمرار على الباقة المجانية (عقار واحد وحتى 3 وحدات).',
        '',
        `إعدادات الاشتراك: ${input.billingUrl}`,
      ]
        .filter(Boolean)
        .join('\n'),
    };
  }

  const subject = `Update on your trial extension request (${input.referenceCode}) — Eirady`;
  const paragraphsHtml = [
    `Thank you for submitting trial extension request <strong>${ref}</strong>. Unfortunately, we are unable to approve an extension at this time.`,
    ...(noteBlockHtml ? [noteBlockHtml] : []),
    '<strong>Your records stay completely safe:</strong> you can continue using the Free plan (1 active property and up to 3 active units) with full read access to your ledger and ongoing rent collection on existing leases.',
  ];
  return {
    subject,
    html: renderBrandedEmailShell({
      locale: 'en',
      subject,
      greeting: `Hello ${name},`,
      paragraphsHtml,
      ctaLabel: 'View Billing Settings',
      ctaUrl: input.billingUrl,
      footerNote:
        'Feel free to reach out anytime through our Contact page if you have questions.',
    }),
    text: [
      `Hello ${input.landlordName},`,
      '',
      `Thank you for submitting trial extension request (${input.referenceCode}). Unfortunately, we are unable to approve an extension at this time.`,
      input.decisionNote ? `Note from team: ${input.decisionNote}` : '',
      'Your financial records stay safe and you can continue on the Free plan (1 property, up to 3 active units).',
      '',
      `Billing Settings: ${input.billingUrl}`,
    ]
      .filter(Boolean)
      .join('\n'),
  };
}
