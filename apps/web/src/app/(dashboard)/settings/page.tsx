import { useTranslations } from 'next-intl';
import { SettingsForms } from '@/features/auth/settings-forms';

export default function SettingsPage() {
  const t = useTranslations('settings');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          {t('title')}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
      </div>
      <SettingsForms />
    </div>
  );
}
