import { AUTH_COOKIE_NAMES, type SupportedLocale } from '@pms/shared';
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

export function formatDateRange(
  startDate: string,
  endDate: string,
  locale: SupportedLocale = 'ar',
): string {
  const arrow = locale === 'ar' ? '←' : '→';
  return `${formatCairoDate(startDate, locale)} ${arrow} ${formatCairoDate(endDate, locale)}`;
}

export function setClientLocaleCookie(locale: SupportedLocale): void {
  if (typeof document === 'undefined') {
    return;
  }
  const maxAge = 365 * 24 * 60 * 60;
  document.cookie = `${AUTH_COOKIE_NAMES.LOCALE}=${locale}; path=/; max-age=${maxAge}; SameSite=Lax`;
}
