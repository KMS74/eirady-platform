import * as React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { VerifyEmailView } from '@/features/auth/verify-email-view';

export default function VerifyEmailPage() {
  return (
    <React.Suspense
      fallback={<Skeleton className="h-72 w-full rounded-xl" />}
    >
      <VerifyEmailView />
    </React.Suspense>
  );
}
