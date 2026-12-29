export const SUPPORTED_LOCALES = ['ar', 'en'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SupportedLocale = 'ar';
export const DEFAULT_TIMEZONE = 'Africa/Cairo';
export const DEFAULT_CURRENCY = 'EGP';

export const SUPPORTED_CURRENCIES = ['EGP'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const AUTH_COOKIE_NAMES = {
  ACCESS_TOKEN: 'eirady_access_token',
  REFRESH_TOKEN: 'eirady_refresh_token',
  LOCALE: 'eirady_locale',
} as const;

export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;
export type PageSizeOption = (typeof PAGE_SIZE_OPTIONS)[number];

export const RENT_SCHEDULE_DEFAULT_PAGE_SIZE = 12;
export const RENT_SCHEDULE_PAGE_SIZE_OPTIONS = [6, 12, 24, 36, 60] as const;
export type RentSchedulePageSizeOption =
  (typeof RENT_SCHEDULE_PAGE_SIZE_OPTIONS)[number];
