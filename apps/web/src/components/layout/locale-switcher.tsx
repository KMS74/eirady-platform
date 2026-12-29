'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import { Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { setClientLocaleCookie } from '@/lib/utils';
import { applyLocalizedZodErrorMap } from '@/lib/validations/zod-error-map';

export function LocaleSwitcher({
  onLocaleSelected,
}: {
  onLocaleSelected?: (nextLocale: SupportedLocale) => void;
}) {
  const locale = useLocale() as SupportedLocale;
  const t = useTranslations('app');
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  const handleToggle = () => {
    const nextLocale: SupportedLocale = locale === 'ar' ? 'en' : 'ar';
    setClientLocaleCookie(nextLocale);
    applyLocalizedZodErrorMap(nextLocale);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = nextLocale;
      document.documentElement.dir = nextLocale === 'ar' ? 'rtl' : 'ltr';
    }
    onLocaleSelected?.(nextLocale);
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={isPending}
      onClick={handleToggle}
      aria-label={t('switchLanguage')}
      className="h-9 gap-1.5 rounded-lg px-2.5 sm:px-3"
    >
      <Languages className="h-4 w-4 shrink-0 text-muted-foreground" />
      <span className="text-xs font-semibold sm:hidden">
        {locale === 'ar' ? 'EN' : 'ع'}
      </span>
      <span className="hidden text-xs font-medium sm:inline">
        {t('switchLanguage')}
      </span>
    </Button>
  );
}
