'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { SubscriptionBanner } from '@/components/billing/subscription-banner';
import { UpgradeDialog } from '@/components/billing/upgrade-dialog';
import { AppSidebar } from './app-sidebar';
import { PendingDeletionBanner } from './pending-deletion-banner';
import { TopHeader } from './top-header';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [pathname]);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        {/* Subtle Architectural Ambient Glow behind Frosted Glass Panels */}
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden"
        >
          <div className="absolute -top-28 start-1/4 h-80 w-80 rounded-full bg-emerald-400/12 blur-3xl dark:bg-emerald-500/12" />
          <div className="absolute top-1/3 -end-20 h-96 w-96 rounded-full bg-teal-400/10 blur-3xl dark:bg-teal-500/10" />
        </div>
        <TopHeader />
        <PendingDeletionBanner />
        <SubscriptionBanner />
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
