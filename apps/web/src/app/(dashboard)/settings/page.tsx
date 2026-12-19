'use client';

import * as React from 'react';
import { CreditCard, Database, ShieldCheck, UserCog } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PrivacySettings } from '@/features/auth/privacy-settings';
import { SecuritySettings } from '@/features/auth/security-settings';
import { SettingsForms } from '@/features/auth/settings-forms';
import { BillingSettings } from '@/features/billing/billing-settings';

export default function SettingsPage() {
  const t = useTranslations('settings');
  const searchParams = useSearchParams();
  const router = useRouter();

  const tabParam = searchParams.get('tab');
  const activeTab =
    tabParam === 'billing'
      ? 'billing'
      : tabParam === 'security'
        ? 'security'
        : tabParam === 'privacy'
          ? 'privacy'
          : 'account';

  const handleTabChange = (next: string) => {
    const url = next === 'account' ? '/settings' : `/settings?tab=${next}`;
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
        <TabsList className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto">
          <TabsTrigger value="account" className="gap-1.5">
            <UserCog className="h-4 w-4" />
            <span>{t('tabs.account')}</span>
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            <span>{t('tabs.security')}</span>
          </TabsTrigger>
          <TabsTrigger value="privacy" className="gap-1.5">
            <Database className="h-4 w-4" />
            <span>{t('tabs.privacy')}</span>
          </TabsTrigger>
          <TabsTrigger value="billing" className="gap-1.5">
            <CreditCard className="h-4 w-4" />
            <span>{t('tabs.billing')}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="account">
          <SettingsForms />
        </TabsContent>

        <TabsContent value="security">
          <SecuritySettings />
        </TabsContent>

        <TabsContent value="privacy">
          <PrivacySettings />
        </TabsContent>

        <TabsContent value="billing">
          <BillingSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
}
