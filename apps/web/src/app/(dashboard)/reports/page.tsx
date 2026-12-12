import * as React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ReportsWorkspace } from '@/features/reports/reports-workspace';

export default function ReportsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-12 w-64 rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </div>
      }
    >
      <ReportsWorkspace />
    </React.Suspense>
  );
}
