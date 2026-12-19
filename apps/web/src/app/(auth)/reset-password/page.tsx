import * as React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ResetPasswordForm } from '@/features/auth/reset-password-form';

export default function ResetPasswordPage() {
  return (
    <React.Suspense
      fallback={<Skeleton className="h-72 w-full rounded-xl" />}
    >
      <ResetPasswordForm />
    </React.Suspense>
  );
}
