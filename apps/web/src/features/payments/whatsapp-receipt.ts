import {
  PaymentMethod,
  type PaymentDetailDto,
  type SupportedLocale,
} from '@eirady/shared';
import { formatCairoDate, formatEgp } from '@/lib/utils';

const METHOD_LABELS: Record<SupportedLocale, Record<PaymentMethod, string>> = {
  ar: {
    [PaymentMethod.INSTAPAY]: 'إنستاباي',
    [PaymentMethod.CASH]: 'كاش',
    [PaymentMethod.BANK_TRANSFER]: 'تحويل بنكي',
    [PaymentMethod.OTHER]: 'أخرى',
  },
  en: {
    [PaymentMethod.INSTAPAY]: 'InstaPay',
    [PaymentMethod.CASH]: 'Cash',
    [PaymentMethod.BANK_TRANSFER]: 'Bank Transfer',
    [PaymentMethod.OTHER]: 'Other',
  },
};

export function normalizeEgyptPhoneForWhatsApp(
  rawPhone?: string | null,
): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('20') && digits.length >= 11) return digits;
  if (digits.length === 11 && digits.startsWith('01')) {
    return `2${digits}`;
  }
  return digits;
}

export function formatAllocationMonthLabel(
  periodStart: string,
  locale: SupportedLocale,
): string {
  const date = new Date(`${periodStart.slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) {
    return periodStart;
  }
  return new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB',
    {
      timeZone: 'UTC',
      month: 'long',
      year: 'numeric',
    },
  ).format(date);
}

export function getPaymentReceiptShortNo(paymentId: string): string {
  return `RCP-${paymentId.slice(0, 8).toUpperCase()}`;
}

export function buildPublicReceiptUrl(
  shareToken: string | null | undefined,
): string | null {
  if (!shareToken) return null;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/receipt/${shareToken}`;
}

export function buildWhatsAppReceiptSummary(
  payment: PaymentDetailDto,
  locale: SupportedLocale,
  shareUrl?: string | null,
): string {
  const isAr = locale === 'ar';
  const receiptShortNo = getPaymentReceiptShortNo(payment.id);
  const issuerLabel = payment.landlordBusinessName
    ? `${payment.landlordBusinessName} (${payment.landlordName})`
    : payment.landlordName;
  const methodLabel =
    METHOD_LABELS[locale][payment.paymentMethod] ?? payment.paymentMethod;

  const activeAllocations = payment.allocations.filter((a) => !a.isReversed);
  const unallocatedNum = Number(payment.unallocatedAmount);

  const lines: string[] = [
    isAr
      ? `*إيصال دفع إيجار* (${receiptShortNo})`
      : `*Rent Payment Receipt* (${receiptShortNo})`,
    isAr
      ? `المستأجر: ${payment.tenantName}`
      : `Tenant: ${payment.tenantName}`,
    isAr
      ? `العقار والوحدة: ${payment.propertyName} — ${payment.unitNumber}`
      : `Property & Unit: ${payment.propertyName} — ${payment.unitNumber}`,
    isAr
      ? `المبلغ المستلم: *${formatEgp(payment.amount, 'ar')}*`
      : `Amount Received: *${formatEgp(payment.amount, 'en')}*`,
    isAr
      ? `تاريخ الاستلام: ${formatCairoDate(payment.paymentDate, 'ar')}`
      : `Payment Date: ${formatCairoDate(payment.paymentDate, 'en')}`,
    isAr
      ? `طريقة الدفع: ${methodLabel}`
      : `Payment Method: ${methodLabel}`,
  ];

  if (payment.referenceNumber) {
    lines.push(
      isAr
        ? `رقم المرجع: ${payment.referenceNumber}`
        : `Reference No.: ${payment.referenceNumber}`,
    );
  }

  if (activeAllocations.length > 0) {
    lines.push(
      isAr ? 'الشهور المغطاة بهذه الدفعة:' : 'Months Covered:',
    );
    const maxPreview = 6;
    for (const alloc of activeAllocations.slice(0, maxPreview)) {
      const monthLabel = formatAllocationMonthLabel(alloc.periodStart, locale);
      lines.push(
        `• ${monthLabel}: ${formatEgp(alloc.allocatedAmount, locale)}`,
      );
    }
    if (activeAllocations.length > maxPreview) {
      const extraCount = activeAllocations.length - maxPreview;
      lines.push(
        isAr
          ? `• +${extraCount} شهور أخرى (راجع الإيصال الكامل)`
          : `• +${extraCount} more months (see full receipt)`,
      );
    }
  }

  if (unallocatedNum > 0) {
    lines.push(
      isAr
        ? `رصيد مقدّم متبقي على العقد: ${formatEgp(payment.unallocatedAmount, 'ar')}`
        : `Remaining Advance Balance: ${formatEgp(payment.unallocatedAmount, 'en')}`,
    );
  }

  if (shareUrl) {
    lines.push('');
    lines.push(
      isAr
        ? `عرض وتحميل الإيصال الرسمي (PDF):\n${shareUrl}`
        : `View & download official receipt (PDF):\n${shareUrl}`,
    );
  }

  lines.push('');
  lines.push(isAr ? `المالك: ${issuerLabel}` : `Landlord: ${issuerLabel}`);

  if (payment.showPoweredByBranding) {
    lines.push(
      isAr
        ? '— مدعوم بواسطة إيرادي (Eirady) — لإدارة الإيجارات'
        : '— Powered by Eirady — Simple Property Management',
    );
  }

  return lines.join('\n');
}

export function buildWhatsAppReceiptHref(
  payment: PaymentDetailDto,
  locale: SupportedLocale,
  shareUrl?: string | null,
): string {
  const digits = normalizeEgyptPhoneForWhatsApp(payment.tenantPhone);
  const text = buildWhatsAppReceiptSummary(payment, locale, shareUrl);
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(text)}`;
}
