import {
  AUTH_COOKIE_NAMES,
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@eirady/shared';
import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';
import { getCachedMessages } from './cached-messages';

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get(AUTH_COOKIE_NAMES.LOCALE)?.value;

  const locale: SupportedLocale =
    rawLocale && SUPPORTED_LOCALES.includes(rawLocale as SupportedLocale)
      ? (rawLocale as SupportedLocale)
      : DEFAULT_LOCALE;

  const messages = await getCachedMessages(locale);

  return {
    locale,
    messages,
    timeZone: 'Africa/Cairo',
  };
});
