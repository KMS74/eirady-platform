'use client';

import * as React from 'react';
import { DirectionProvider } from '@base-ui/react/direction-provider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { SupportedLocale } from '@eirady/shared';
import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import { MotionConfig } from 'motion/react';
import { ThemeProvider, useTheme } from 'next-themes';
import { Toaster } from 'sonner';
import { applyLocalizedZodErrorMap } from '@/lib/validations/zod-error-map';

function ThemedToaster({ locale }: { locale: SupportedLocale }) {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      position={locale === 'ar' ? 'bottom-left' : 'bottom-right'}
      richColors
      closeButton
    />
  );
}

export function AppProviders({
  children,
  locale,
}: {
  children: React.ReactNode;
  locale: SupportedLocale;
}) {
  // Synchronize Zod's global validation messages with the active app language
  applyLocalizedZodErrorMap(locale);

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
    <DirectionProvider direction={locale === 'ar' ? 'rtl' : 'ltr'}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <QueryClientProvider client={queryClient}>
          <MotionConfig reducedMotion="user">
            <TooltipPrimitive.Provider delay={250}>
              {children}
              <ThemedToaster locale={locale} />
            </TooltipPrimitive.Provider>
          </MotionConfig>
        </QueryClientProvider>
      </ThemeProvider>
    </DirectionProvider>
  );
}
