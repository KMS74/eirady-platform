'use client';

import * as React from 'react';
import { CreditCard, UserCog } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SettingsForms } from '@/features/auth/settings-forms';
import { BillingSettings } from '@/features/billing/billing-settings';

export default function SettingsPage() {
  const t = useTranslations('settings');
  const searchParams = useSearchParams();
  const router = useRouter();

  const tabParam = searchParams.get('tab');
  const activeTab = tabParam === 'billing' ? 'billing' : 'account';

  const handleTabChange = (next: string) => {
    const url = next === 'billing' ? '/settings?tab=billing' : '/settings';
    router.replace(url, { scroll: false });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          {t('title')}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
      </div>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList>
          <TabsTrigger value="account" className="gap-1.5">
            <UserCog className="h-4 w-4" />
            <span>{t('tabs.account')}</span>
          </TabsTrigger>
          <TabsTrigger value="billing" className="gap-1.5">
            <CreditCard className="h-4 w-4" />
            <span>{t('tabs.billing')}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="account">
          <SettingsForms />
        </TabsContent>

        <TabsContent value="billing">
          <BillingSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
}
