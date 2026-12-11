'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { SUPPORTED_LOCALES } from '@pms/shared';
import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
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
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useChangePassword,
  useCurrentUser,
  useUpdateProfile,
} from '@/features/auth/hooks';

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(150),
  phone: z.string().trim().max(30).optional(),
  preferredLanguage: z.enum(SUPPORTED_LOCALES),
  timezone: z.string().min(3).max(64),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

type PasswordFormValues = z.infer<typeof passwordSchema>;

export function SettingsForms() {
  const tSettings = useTranslations('settings');
  const tAuth = useTranslations('auth');
  const tCommon = useTranslations('common');
  const router = useRouter();

  const { data: user, isLoading } = useCurrentUser();
  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      preferredLanguage: 'ar',
      timezone: 'Africa/Cairo',
    },
  });

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
    },
  });

  React.useEffect(() => {
    if (user) {
      profileForm.reset({
        fullName: user.fullName,
        phone: user.phone ?? '',
        preferredLanguage: user.preferredLanguage,
        timezone: user.timezone,
      });
    }
  }, [user, profileForm]);

  const onSaveProfile = async (values: ProfileFormValues) => {
    try {
      await updateProfileMutation.mutateAsync({
        fullName: values.fullName,
        phone: values.phone && values.phone.length > 0 ? values.phone : null,
        preferredLanguage: values.preferredLanguage,
        timezone: values.timezone,
      });
      toast.success(tSettings('profileSaved'));
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to update profile',
      );
    }
  };

  const onChangePassword = async (values: PasswordFormValues) => {
    try {
      await changePasswordMutation.mutateAsync(values);
      passwordForm.reset();
      toast.success(tSettings('passwordSaved'));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to change password',
      );
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {tSettings('profileSection')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={profileForm.handleSubmit(onSaveProfile)}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div className="space-y-1.5">
              <Label htmlFor="settings-fullName">{tAuth('fullName')}</Label>
              <Input
                id="settings-fullName"
                {...profileForm.register('fullName')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-phone">{tAuth('phone')}</Label>
              <Input
                id="settings-phone"
                dir="ltr"
                {...profileForm.register('phone')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-language">{tSettings('language')}</Label>
              <NativeSelect
                id="settings-language"
                {...profileForm.register('preferredLanguage')}
              >
                <option value="ar">{tSettings('languageAr')}</option>
                <option value="en">{tSettings('languageEn')}</option>
              </NativeSelect>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-timezone">{tSettings('timezone')}</Label>
              <NativeSelect
                id="settings-timezone"
                dir="ltr"
                {...profileForm.register('timezone')}
              >
                <option value="Africa/Cairo">Africa/Cairo (Egypt)</option>
                <option value="Asia/Riyadh">Asia/Riyadh</option>
                <option value="Asia/Dubai">Asia/Dubai</option>
                <option value="UTC">UTC</option>
              </NativeSelect>
            </div>

            <div className="sm:col-span-2 flex justify-end pt-2">
              <Button
                type="submit"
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

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {tSettings('securitySection')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={passwordForm.handleSubmit(onChangePassword)}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div className="space-y-1.5">
              <Label htmlFor="currentPassword">
                {tSettings('currentPassword')}
              </Label>
              <Input
                id="currentPassword"
                type="password"
                dir="ltr"
                {...passwordForm.register('currentPassword')}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="newPassword">{tSettings('newPassword')}</Label>
              <Input
                id="newPassword"
                type="password"
                dir="ltr"
                {...passwordForm.register('newPassword')}
              />
            </div>

            <div className="sm:col-span-2 flex justify-end pt-2">
              <Button
                type="submit"
                variant="outline"
                disabled={changePasswordMutation.isPending}
              >
                {changePasswordMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                <span>{tSettings('updatePassword')}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
