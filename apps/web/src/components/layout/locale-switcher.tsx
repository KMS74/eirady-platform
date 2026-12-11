'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import { Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { setClientLocaleCookie } from '@/lib/utils';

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
      className="gap-1.5"
    >
      <Languages className="h-4 w-4" />
      <span>{t('switchLanguage')}</span>
    </Button>
  );
}
