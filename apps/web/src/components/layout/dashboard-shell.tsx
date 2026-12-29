'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { SubscriptionBanner } from '@/components/billing/subscription-banner';
import { UpgradeDialog } from '@/components/billing/upgrade-dialog';
import { ErrorStateCard } from '@/components/system/error-state-card';
import { useCurrentUser } from '@/features/auth/hooks';
import { ApiClientError } from '@/lib/api/client';
import { subscribeSessionExpired } from '@/lib/auth/session-events';
import { AppSidebar } from './app-sidebar';
import { MobileAppBanner } from './mobile-app-banner';
import { PendingDeletionBanner } from './pending-deletion-banner';
import { TopHeader } from './top-header';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const redirectingRef = React.useRef(false);

  const { data: user, isPending, isError, error, refetch } = useCurrentUser();
  const isUnauthorized =
    error instanceof ApiClientError && error.statusCode === 401;

  const redirectToLogin = React.useCallback(() => {
    if (redirectingRef.current) {
      return;
    }
    redirectingRef.current = true;
    queryClient.clear();
    if (typeof window !== 'undefined') {
      window.location.replace('/login');
    }
  }, [queryClient]);

  React.useEffect(() => {
    return subscribeSessionExpired(redirectToLogin);
  }, [redirectToLogin]);

  React.useEffect(() => {
    if (isUnauthorized) {
      redirectToLogin();
    }
  }, [isUnauthorized, redirectToLogin]);

  React.useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [pathname]);

  if (isError && !isUnauthorized) {
    return (
      <ErrorStateCard
        error={
          error instanceof Error ? error : new Error('Failed to load session')
        }
        reset={() => {
          void refetch();
        }}
        variant="standalone"
      />
    );
  }

  if (isPending || !user) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background p-6">
        <div className="w-full max-w-5xl space-y-4">
          <Skeleton className="h-12 w-56 rounded-lg" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <TopHeader />
        <PendingDeletionBanner />
        <SubscriptionBanner />
        <MobileAppBanner />
        <div
          ref={scrollContainerRef}
          className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden print:overflow-visible"
        >
          <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8 print:max-w-none print:p-0">
            <React.Suspense
              fallback={<Skeleton className="h-64 w-full rounded-xl" />}
            >
              {children}
            </React.Suspense>
          </main>
        </div>
        <UpgradeDialog />
      </SidebarInset>
    </SidebarProvider>
  );
}
