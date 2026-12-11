'use client';

import * as React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { SupportedLocale } from '@pms/shared';
import { Toaster } from 'sonner';

export function AppProviders({
  children,
  locale,
}: {
  children: React.ReactNode;
  locale: SupportedLocale;
}) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        dir={locale === 'ar' ? 'rtl' : 'ltr'}
        position={locale === 'ar' ? 'bottom-left' : 'bottom-right'}
        richColors
      />
    </QueryClientProvider>
  );
}
