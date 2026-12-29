import type { SupportedLocale } from '@eirady/shared';
import { cacheLife, cacheTag } from 'next/cache';

export async function getCachedMessages(locale: SupportedLocale) {
  'use cache';
  cacheLife('max');
  cacheTag('i18n-messages', `i18n-messages-${locale}`);

  const messagesModule = await import(`../../messages/${locale}.json`);
  return messagesModule.default;
}
