import {
  AUTH_COOKIE_NAMES,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@eirady/shared';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatEgp(
  amount: string | number,
  locale: SupportedLocale = 'ar',
): string {
  const numeric = typeof amount === 'string' ? Number(amount) : amount;
  const safeValue = Number.isFinite(numeric) ? numeric : 0;

  return new Intl.NumberFormat(
    locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-EG',
    {
      style: 'currency',
      currency: 'EGP',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  ).format(safeValue);
}

export function formatCairoDate(
  dateInput: string,
  locale: SupportedLocale = 'ar',
): string {
  if (!dateInput) {
    return '—';
  }
  const normalized =
    dateInput.length === 10 ? `${dateInput}T00:00:00.000Z` : dateInput;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    return dateInput;
  }

  return new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB',
    {
      timeZone: dateInput.length === 10 ? 'UTC' : 'Africa/Cairo',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    },
  ).format(date);
}

export function formatCairoDateTime(
  dateInput: string,
  locale: SupportedLocale = 'ar',
): string {
  if (!dateInput) {
    return '—';
  }
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return dateInput;
  }

  return new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB',
    {
      timeZone: 'Africa/Cairo',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    },
  ).format(date);
}

export function formatRelativeTime(
  isoTimestamp: string,
  locale: SupportedLocale = 'ar',
): string {
  if (!isoTimestamp) {
    return '—';
  }
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }

  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
  const absSeconds = Math.abs(diffSeconds);

  if (absSeconds < 60) {
    return locale === 'ar' ? 'الآن' : 'Just now';
  }

  const rtf = new Intl.RelativeTimeFormat(
    locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en',
    { numeric: 'auto' },
  );

  if (absSeconds < 3600) {
    return rtf.format(Math.round(diffSeconds / 60), 'minute');
  }
  if (absSeconds < 86_400) {
    return rtf.format(Math.round(diffSeconds / 3600), 'hour');
  }
  if (absSeconds < 7 * 86_400) {
    return rtf.format(Math.round(diffSeconds / 86_400), 'day');
  }

  return formatCairoDate(isoTimestamp, locale);
}

export function formatDateRange(
  startDate: string,
  endDate: string,
  locale: SupportedLocale = 'ar',
): string {
  const arrow = locale === 'ar' ? '←' : '→';
  return `${formatCairoDate(startDate, locale)} ${arrow} ${formatCairoDate(endDate, locale)}`;
}

const ARABIC_ORDINAL_FLOORS: Record<number, string> = {
  1: 'الأول',
  2: 'الثاني',
  3: 'الثالث',
  4: 'الرابع',
  5: 'الخامس',
  6: 'السادس',
  7: 'السابع',
  8: 'الثامن',
  9: 'التاسع',
  10: 'العاشر',
};

function formatEnglishOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/**
 * Formats a unit's floor value into a clear, localized Egyptian-convention label
 * (0 / G -> Ground / الأرضي, 1 -> 1st Floor / الدور الأول, etc.), preserving custom text.
 */
export function formatFloorLabel(
  floor: string | null | undefined,
  locale: SupportedLocale = 'ar',
): string {
  const trimmed = floor?.trim();
  if (!trimmed) {
    return '—';
  }

  const normalized = trimmed.toLowerCase();
  const isAr = locale === 'ar';

  if (
    normalized === '0' ||
    normalized === 'g' ||
    normalized === 'gf' ||
    normalized === 'ground' ||
    normalized === 'ground floor' ||
    normalized === 'أرضي' ||
    normalized === 'الأرضي' ||
    normalized === 'الارضي'
  ) {
    return isAr ? 'الأرضي' : 'Ground';
  }

  if (
    normalized === 'b' ||
    normalized === 'basement' ||
    normalized === 'بدروم' ||
    normalized === 'البدروم'
  ) {
    return isAr ? 'البدروم' : 'Basement';
  }

  if (
    normalized === 'm' ||
    normalized === 'mezzanine' ||
    normalized === 'ميزانين' ||
    normalized === 'الميزانين'
  ) {
    return isAr ? 'الميزانين' : 'Mezzanine';
  }

  if (
    normalized === 'r' ||
    normalized === 'roof' ||
    normalized === 'رووف' ||
    normalized === 'الرووف' ||
    normalized === 'سطح'
  ) {
    return isAr ? 'الرووف' : 'Roof';
  }

  if (/^-?\d+$/.test(normalized)) {
    const num = Number.parseInt(normalized, 10);
    if (num < 0) {
      const level = Math.abs(num);
      return isAr
        ? level === 1
          ? 'البدروم'
          : `البدروم ${level}`
        : level === 1
          ? 'Basement'
          : `Basement ${level}`;
    }
    if (num >= 1) {
      if (isAr) {
        const ordinal = ARABIC_ORDINAL_FLOORS[num];
        return ordinal ? `الدور ${ordinal}` : `الدور ${num}`;
      }
      return `${formatEnglishOrdinal(num)} Floor`;
    }
  }

  return trimmed;
}

export function getClientLocaleCookie(): SupportedLocale | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${AUTH_COOKIE_NAMES.LOCALE}=([^;]+)`),
  );
  const raw = match?.[1] ? decodeURIComponent(match[1]) : null;
  if (raw && SUPPORTED_LOCALES.includes(raw as SupportedLocale)) {
    return raw as SupportedLocale;
  }
  return null;
}

export function syncDocumentLocale(locale: SupportedLocale): void {
  if (typeof document === 'undefined') {
    return;
  }
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const root = document.documentElement;
  if (root.lang !== locale) {
    root.lang = locale;
  }
  if (root.dir !== dir) {
    root.dir = dir;
  }
}

export function setClientLocaleCookie(locale: SupportedLocale): void {
  if (typeof document === 'undefined') {
    return;
  }
  const maxAge = 365 * 24 * 60 * 60;
  document.cookie = `${AUTH_COOKIE_NAMES.LOCALE}=${locale}; path=/; max-age=${maxAge}; SameSite=Lax`;
  syncDocumentLocale(locale);
}
