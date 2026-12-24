import type { SupportedLocale } from '@pms/shared';

export const PAYMOB_SANDBOX_TEST_CARD = {
  number: '5123456789012346',
  formattedNumber: '5123 4567 8901 2346',
  holder: 'Test Account',
  expiryMonth: '01',
  expiryYear: '39',
  cvv: '123',
} as const;

export interface PilotSupportLink {
  href: string;
  kind: 'whatsapp' | 'email';
}

export interface PilotSupportLinkOptions {
  locale?: SupportedLocale;
  email?: string | null;
  fullName?: string | null;
  currentPlan?: string | null;
}

export function buildPilotRequestMessage(
  options: PilotSupportLinkOptions = {},
): string {
  const locale = options.locale ?? 'ar';
  const lines: string[] = [];

  if (locale === 'ar') {
    lines.push('مرحباً فريق إيرادي،');
    lines.push('أرغب في طلب تمديد الفترة التجريبية المجانية (Early-Access Pilot) لحسابي.');
    if (options.fullName?.trim()) {
      lines.push(`• الاسم: ${options.fullName.trim()}`);
    }
    if (options.email?.trim()) {
      lines.push(`• البريد الإلكتروني: ${options.email.trim()}`);
    }
    if (options.currentPlan?.trim()) {
      lines.push(`• الباقة الحالية: ${options.currentPlan.trim()}`);
    }
    lines.push('• عدد الوحدات التقريبي: ');
  } else {
    lines.push('Hello Eirady team,');
    lines.push(
      "I'd like to request a free Early-Access Pilot extension for my account.",
    );
    if (options.fullName?.trim()) {
      lines.push(`• Name: ${options.fullName.trim()}`);
    }
    if (options.email?.trim()) {
      lines.push(`• Account email: ${options.email.trim()}`);
    }
    if (options.currentPlan?.trim()) {
      lines.push(`• Current plan: ${options.currentPlan.trim()}`);
    }
    lines.push('• Approximate number of units: ');
  }

  return lines.join('\n');
}

export function getPilotSupportLink(
  options: PilotSupportLinkOptions = {},
): PilotSupportLink | null {
  const locale = options.locale ?? 'ar';
  const message = buildPilotRequestMessage(options);

  const rawWhatsapp = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.trim();
  if (rawWhatsapp) {
    let baseHref: string;
    if (/^https?:\/\//i.test(rawWhatsapp)) {
      baseHref = rawWhatsapp;
    } else {
      const digits = rawWhatsapp.replace(/[^\d]/g, '');
      const normalized = /^01\d{9}$/.test(digits) ? `2${digits}` : digits;
      baseHref = `https://wa.me/${normalized}`;
    }
    const separator = baseHref.includes('?') ? '&' : '?';
    return {
      href: `${baseHref}${separator}text=${encodeURIComponent(message)}`,
      kind: 'whatsapp',
    };
  }

  const rawEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  if (rawEmail) {
    const baseHref = rawEmail.startsWith('mailto:')
      ? rawEmail
      : `mailto:${rawEmail}`;
    const subject =
      locale === 'ar'
        ? 'طلب تمديد الفترة التجريبية المجانية — إيرادي'
        : 'Free Early-Access Pilot Extension Request — Eirady';
    const separator = baseHref.includes('?') ? '&' : '?';
    return {
      href: `${baseHref}${separator}subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`,
      kind: 'email',
    };
  }

  return null;
}
