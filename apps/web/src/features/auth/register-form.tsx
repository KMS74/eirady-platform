'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import type { SupportedLocale } from '@eirady/shared';
import { Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { useRegister } from '@/features/auth/hooks';
import { localizeApiError } from '@/lib/api/error-messages';
import {
  fullNameSchema,
  newPasswordSchema,
  optionalPhoneSchema,
  requiredEmailSchema,
} from '@/lib/validations/schemas';

const registerSchema = z.object({
  fullName: fullNameSchema(150),
  email: requiredEmailSchema(255),
  phone: optionalPhoneSchema,
  password: newPasswordSchema,
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const t = useTranslations('auth');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();
  const registerMutation = useRegister();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const result = await registerMutation.mutateAsync({
        ...values,
        phone: values.phone || undefined,
        preferredLanguage: locale,
      });
      const params = new URLSearchParams({
        email: result.user.email,
        sent: '1',
        cooldown: String(result.resendCooldownSeconds),
      });
      router.replace(`/verify-email?${params.toString()}`);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <Card className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r from-transparent via-brand to-transparent opacity-80"
      />
      <CardHeader className="space-y-1.5">
        <CardTitle className="font-display text-2xl font-bold tracking-tight">
          {t('registerTitle')}
        </CardTitle>
        <CardDescription>{t('registerSubtitle')}</CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="fullName">{t('fullName')}</Label>
            <Input
              id="fullName"
              autoComplete="name"
              {...register('fullName')}
            />
            {errors.fullName ? (
              <p className="text-xs text-destructive">
                {errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">{t('email')}</Label>
            <Input
              id="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              placeholder="landlord@example.com"
              {...register('email')}
            />
            {errors.email ? (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone">{t('phone')}</Label>
            <Input
              id="phone"
              type="tel"
              dir="ltr"
              placeholder="+201001234567"
              {...register('phone')}
            />
            {errors.phone ? (
              <p className="text-xs text-destructive">{errors.phone.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">{t('password')}</Label>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              {...register('password')}
            />
            {errors.password ? (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            ) : null}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button
            type="submit"
            className="w-full"
            disabled={registerMutation.isPending}
          >
            {registerMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            <span>{t('registerButton')}</span>
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            {t('haveAccount')}{' '}
            <Link
              href="/login"
              className="font-semibold text-brand hover:underline"
            >
              {t('signInLink')}
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
