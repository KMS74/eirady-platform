'use client';

import { ErrorStateCard } from '@/components/system/error-state-card';

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorStateCard error={error} reset={reset} variant="standalone" />;
}
