'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { SUPPORTED_LOCALES, type SupportedLocale } from '@eirady/shared';
import { BadgeCheck, Loader2, Monitor, Moon, Sun } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useCurrentUser, useUpdateProfile } from '@/features/auth/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import { cn } from '@/lib/utils';
import {
  fullNameSchema,
  optionalPhoneSchema,
} from '@/lib/validations/schemas';
import { applyLocalizedZodErrorMap } from '@/lib/validations/zod-error-map';

const profileSchema = z.object({
  fullName: fullNameSchema(150),
  businessName: z.string().trim().max(180).optional(),
  phone: optionalPhoneSchema,
  preferredLanguage: z.enum(SUPPORTED_LOCALES),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export function SettingsForms() {
  const tSettings = useTranslations('settings');
  const tTheme = useTranslations('app.theme');
  const tAuth = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const { data: user, isLoading } = useCurrentUser();
  const updateProfileMutation = useUpdateProfile();

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: '',
      businessName: '',
      phone: '',
      preferredLanguage: 'ar',
    },
  });

  React.useEffect(() => {
    if (user) {
      profileForm.reset({
        fullName: user.fullName,
        businessName: user.businessName ?? '',
        phone: user.phone ?? '',
        preferredLanguage: user.preferredLanguage,
      });
    }
  }, [user, profileForm]);

  const onSaveProfile = async (values: ProfileFormValues) => {
    try {
      await updateProfileMutation.mutateAsync({
        fullName: values.fullName,
        businessName:
          values.businessName && values.businessName.trim().length > 0
            ? values.businessName.trim()
            : null,
        phone: values.phone && values.phone.length > 0 ? values.phone : null,
        preferredLanguage: values.preferredLanguage,
      });
      applyLocalizedZodErrorMap(values.preferredLanguage);
      if (typeof document !== 'undefined') {
        document.documentElement.lang = values.preferredLanguage;
        document.documentElement.dir =
          values.preferredLanguage === 'ar' ? 'rtl' : 'ltr';
      }
      toast.success(tSettings('profileSaved'));
      router.refresh();
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    );
  }

  const activeTheme = mounted ? (theme ?? 'system') : 'system';

  return (
    <div className="space-y-6">
      {/* Appearance Selector Card */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">
            {tTheme('label')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                { value: 'light', label: tTheme('light'), icon: Sun },
                { value: 'dark', label: tTheme('dark'), icon: Moon },
                { value: 'system', label: tTheme('system'), icon: Monitor },
              ] as const
            ).map((option) => {
              const Icon = option.icon;
              const isSelected = activeTheme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTheme(option.value)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg border p-3.5 text-start text-sm font-medium transition-colors',
                    isSelected
                      ? 'border-brand bg-brand-subtle/50 text-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      isSelected ? 'text-brand' : 'text-muted-foreground',
                    )}
                  />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Profile & Regional Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">
            {tSettings('profileSection')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={profileForm.handleSubmit(onSaveProfile)}
            className="grid gap-4 sm:grid-cols-2"
          >
            {user ? (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="settings-email">{tSettings('email')}</Label>
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-2">
                  <span
                    id="settings-email"
                    dir="ltr"
                    className="min-w-0 flex-1 truncate text-sm text-foreground"
                  >
                    {user.email}
                  </span>
                  {user.emailVerifiedAt ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      <span>{tSettings('emailVerified')}</span>
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                      {tSettings('emailPending')}
                    </span>
                  )}
                </div>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="settings-fullName">{tAuth('fullName')}</Label>
              <Input
                id="settings-fullName"
                {...profileForm.register('fullName')}
              />
              {profileForm.formState.errors.fullName ? (
                <p className="text-xs text-destructive">
                  {profileForm.formState.errors.fullName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-phone">{tAuth('phone')}</Label>
              <Input
                id="settings-phone"
                type="tel"
                dir="ltr"
                {...profileForm.register('phone')}
              />
              {profileForm.formState.errors.phone ? (
                <p className="text-xs text-destructive">
                  {profileForm.formState.errors.phone.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-businessName">
                {tSettings('businessName')}
              </Label>
              <Input
                id="settings-businessName"
                placeholder={tSettings('businessNamePlaceholder')}
                {...profileForm.register('businessName')}
              />
              <p className="text-[11px] text-muted-foreground">
                {tSettings('businessNameHint')}
              </p>
              {profileForm.formState.errors.businessName ? (
                <p className="text-xs text-destructive">
                  {profileForm.formState.errors.businessName.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-language">{tSettings('language')}</Label>
              <Controller
                control={profileForm.control}
                name="preferredLanguage"
                render={({ field }) => (
                  <Select
                    items={{
                      ar: tSettings('languageAr'),
                      en: tSettings('languageEn'),
                    }}
                    value={field.value}
                    onValueChange={(v) => {
                      if (v) field.onChange(v);
                    }}
                  >
                    <SelectTrigger id="settings-language">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ar">
                        {tSettings('languageAr')}
                      </SelectItem>
                      <SelectItem value="en">
                        {tSettings('languageEn')}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="flex justify-end pt-2 sm:col-span-2">
              <Button
                type="submit"
                className="w-full sm:w-auto"
                disabled={updateProfileMutation.isPending}
              >
                {updateProfileMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                <span>{tCommon('save')}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
