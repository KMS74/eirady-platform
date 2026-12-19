import * as React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { VerifyEmailView } from '@/features/auth/verify-email-view';

export default function VerifyEmailPage() {
  return (
    <React.Suspense
      fallback={
        <Card className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-brand to-transparent opacity-80"
          />
          <CardContent className="flex flex-col items-center gap-5 px-6 py-10 sm:px-8 sm:py-12">
            <Skeleton className="h-16 w-16 rounded-2xl" />
            <div className="flex w-full flex-col items-center gap-2.5">
              <Skeleton className="h-6 w-52 rounded-md" />
              <Skeleton className="h-4 w-64 rounded-md" />
            </div>
            <Skeleton className="h-1.5 w-44 rounded-full" />
          </CardContent>
        </Card>
      }
    >
      <VerifyEmailView />
    </React.Suspense>
  );
}
