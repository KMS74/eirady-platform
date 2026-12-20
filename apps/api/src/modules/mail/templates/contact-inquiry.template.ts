import {
  ContactInquiryTopic,
  ContactPortfolioSize,
  type SupportedLocale,
} from '@pms/shared';
import { escapeHtml, renderBrandedEmailShell } from './email-layout';

export interface RenderedEmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export interface ContactOwnerNotificationTemplateInput {
  referenceCode: string;
  fullName: string;
  email: string;
  phone?: string | null;
  topic: ContactInquiryTopic;
  portfolioSize?: ContactPortfolioSize | null;
  subject: string;
  message: string;
  locale: SupportedLocale;
  appUrl: string;
}

export interface ContactConfirmationTemplateInput {
  referenceCode: string;
  fullName: string;
  topic: ContactInquiryTopic;
  subject: string;
  locale: SupportedLocale;
  contactUrl: string;
  faqUrl: string;
}

const TOPIC_LABELS: Record<SupportedLocale, Record<ContactInquiryTopic, string>> = {
  ar: {
    GENERAL: 'استفسار عام',
    SALES_DEMO: 'طلب عرض توضيحي للمنصة',
    PILOT_EXTENSION: 'تمديد الفترة التجريبية',
    BILLING_SUPPORT: 'الباقات والفوترة والاشتراكات',
    TECHNICAL_SUPPORT: 'دعم فني',
    PARTNERSHIP: 'شراكة أو مكاتب إدارة أملاك',
  },
  en: {
    GENERAL: 'General Inquiry',
    SALES_DEMO: 'Product Walkthrough / Demo',
    PILOT_EXTENSION: 'Early-Access Pilot Extension',
    BILLING_SUPPORT: 'Plans, Billing & Subscriptions',
    TECHNICAL_SUPPORT: 'Technical Support',
    PARTNERSHIP: 'Partnership / Property Management Agency',
  },
};

const PORTFOLIO_LABELS: Record<
  SupportedLocale,
  Record<ContactPortfolioSize, string>
> = {
  ar: {
    UNITS_1_3: '1 – 3 وحدات',
    UNITS_4_15: '4 – 15 وحدة',
    UNITS_16_50: '16 – 50 وحدة',
    UNITS_50_PLUS: 'أكثر من 50 وحدة',
  },
  en: {
    UNITS_1_3: '1–3 units',
    UNITS_4_15: '4–15 units',
    UNITS_16_50: '16–50 units',
    UNITS_50_PLUS: '50+ units',
  },
};

export function buildContactOwnerNotificationEmail(
  input: ContactOwnerNotificationTemplateInput,
): RenderedEmailTemplate {
  const topicLabel = TOPIC_LABELS.en[input.topic];
  const portfolioLabel = input.portfolioSize
    ? PORTFOLIO_LABELS.en[input.portfolioSize]
    : 'Not specified';
  const subject = `[Eirady Contact ${input.referenceCode}] ${topicLabel}: ${input.subject}`;

  const safeRef = escapeHtml(input.referenceCode);
  const safeName = escapeHtml(input.fullName);
  const safeEmail = escapeHtml(input.email);
  const safePhone = input.phone ? escapeHtml(input.phone) : 'Not provided';
  const safeTopic = escapeHtml(topicLabel);
  const safePortfolio = escapeHtml(portfolioLabel);
  const safeSubject = escapeHtml(input.subject);
  const safeMessageHtml = escapeHtml(input.message).replace(/\r?\n/g, '<br />');

  const detailsBoxHtml = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;border:1px solid #e2e8f0;border-radius:12px;background-color:#f8fafc;">
      <tr>
        <td style="padding:16px;font-size:14px;line-height:1.65;color:#1e293b;">
          <p style="margin:0 0 6px;"><strong>Reference:</strong> ${safeRef}</p>
          <p style="margin:0 0 6px;"><strong>Name:</strong> ${safeName}</p>
          <p style="margin:0 0 6px;"><strong>Email:</strong> <a href="mailto:${safeEmail}" style="color:#059669;">${safeEmail}</a></p>
          <p style="margin:0 0 6px;"><strong>Phone / WhatsApp:</strong> ${safePhone}</p>
          <p style="margin:0 0 6px;"><strong>Topic:</strong> ${safeTopic}</p>
          <p style="margin:0 0 6px;"><strong>Portfolio Size:</strong> ${safePortfolio}</p>
          <p style="margin:0;"><strong>Language:</strong> ${input.locale.toUpperCase()}</p>
        </td>
      </tr>
    </table>
    <div style="margin:16px 0;padding:16px;border-radius:12px;border:1px solid #cbd5e1;background-color:#ffffff;font-size:14px;line-height:1.7;color:#0f172a;">
      <p style="margin:0 0 8px;font-weight:700;color:#0f2d27;">${safeSubject}</p>
      <p style="margin:0;">${safeMessageHtml}</p>
    </div>`;

  const html = renderBrandedEmailShell({
    locale: 'en',
    subject,
    greeting: `New Contact Inquiry (${input.referenceCode})`,
    paragraphsHtml: [
      `You received a new inquiry from <strong>${safeName}</strong> via the Eirady Contact Us form. Hit Reply in your email client to respond directly to <strong>${safeEmail}</strong>.`,
      detailsBoxHtml,
    ],
    ctaLabel: `Reply to ${input.fullName}`,
    ctaUrl: `mailto:${input.email}?subject=${encodeURIComponent(`Re: ${input.subject} [${input.referenceCode}]`)}`,
    footerNote: `Stored in Eirady database under reference ${input.referenceCode} • ${input.appUrl}`,
  });

  const text = [
    `New Eirady Contact Inquiry (${input.referenceCode})`,
    '',
    `Name: ${input.fullName}`,
    `Email: ${input.email}`,
    `Phone: ${input.phone ?? 'Not provided'}`,
    `Topic: ${topicLabel}`,
    `Portfolio Size: ${portfolioLabel}`,
    `Locale: ${input.locale}`,
    `Subject: ${input.subject}`,
    '',
    'Message:',
    input.message,
    '',
    `Reply directly to ${input.email} to respond.`,
  ].join('\n');

  return { subject, html, text };
}

export function buildContactConfirmationEmail(
  input: ContactConfirmationTemplateInput,
): RenderedEmailTemplate {
  const isArabic = input.locale === 'ar';
  const topicLabel = TOPIC_LABELS[input.locale][input.topic];
  const safeName = escapeHtml(input.fullName);
  const safeRef = escapeHtml(input.referenceCode);
  const safeTopic = escapeHtml(topicLabel);
  const safeSubject = escapeHtml(input.subject);

  if (isArabic) {
    const subject = `تم استلام رسالتك بنجاح — إيرادي (${input.referenceCode})`;
    const summaryHtml = `
      <div style="margin:14px 0;padding:14px 16px;border-radius:12px;border:1px solid #d1fae5;background-color:#f0fdf4;font-size:14px;line-height:1.7;color:#0f2d27;">
        <p style="margin:0 0 4px;"><strong>رقم المتابعة:</strong> <span dir="ltr">${safeRef}</span></p>
        <p style="margin:0 0 4px;"><strong>نوع الاستفسار:</strong> ${safeTopic}</p>
        <p style="margin:0;"><strong>العنوان:</strong> ${safeSubject}</p>
      </div>`;

    const html = renderBrandedEmailShell({
      locale: 'ar',
      subject,
      greeting: `مرحباً ${input.fullName}،`,
      paragraphsHtml: [
        `شكراً لتواصلك مع فريق <strong>إيرادي</strong>. تم استلام رسالتك بنجاح وسيتواصل معك فريقنا خلال يوم عمل واحد (بتوقيت القاهرة).`,
        summaryHtml,
        `في هذه الأثناء، يمكنك تصفح صفحة الأسئلة الشائعة أو دليل المستخدم للحصول على إجابات فورية حول إدارة العقارات والعقود والباقات.`,
      ],
      ctaLabel: 'تصفح الأسئلة الشائعة',
      ctaUrl: input.faqUrl,
      footerNote: `احتفظ برقم المتابعة ${input.referenceCode} عند المتابعة مع فريق إيرادي.`,
    });

    const text = [
      `مرحباً ${input.fullName}،`,
      '',
      'شكراً لتواصلك مع فريق إيرادي. تم استلام رسالتك بنجاح وسنرد عليك خلال يوم عمل واحد.',
      `رقم المتابعة: ${input.referenceCode}`,
      `نوع الاستفسار: ${topicLabel}`,
      `العنوان: ${input.subject}`,
      '',
      `الأسئلة الشائعة: ${input.faqUrl}`,
      `تواصل معنا: ${input.contactUrl}`,
    ].join('\n');

    return { subject, html, text };
  }

  const subject = `We received your message — Eirady (${input.referenceCode})`;
  const summaryHtml = `
    <div style="margin:14px 0;padding:14px 16px;border-radius:12px;border:1px solid #d1fae5;background-color:#f0fdf4;font-size:14px;line-height:1.7;color:#0f2d27;">
      <p style="margin:0 0 4px;"><strong>Reference ID:</strong> ${safeRef}</p>
      <p style="margin:0 0 4px;"><strong>Topic:</strong> ${safeTopic}</p>
      <p style="margin:0;"><strong>Subject:</strong> ${safeSubject}</p>
    </div>`;

  const html = renderBrandedEmailShell({
    locale: 'en',
    subject,
    greeting: `Hi ${input.fullName},`,
    paragraphsHtml: [
      `Thank you for reaching out to the <strong>Eirady</strong> team. We have received your message and will reply within 1 business day (Cairo time).`,
      summaryHtml,
      `While you wait, feel free to browse our FAQ hub for instant answers on leases, rent schedules, security deposits, and billing.`,
    ],
    ctaLabel: 'Browse FAQs',
    ctaUrl: input.faqUrl,
    footerNote: `Keep reference ${input.referenceCode} handy for follow-ups with Eirady support.`,
  });

  const text = [
    `Hi ${input.fullName},`,
    '',
    'Thank you for contacting Eirady. We received your message and will reply within 1 business day (Cairo time).',
    `Reference ID: ${input.referenceCode}`,
    `Topic: ${topicLabel}`,
    `Subject: ${input.subject}`,
    '',
    `FAQs: ${input.faqUrl}`,
    `Contact page: ${input.contactUrl}`,
  ].join('\n');

  return { subject, html, text };
}
