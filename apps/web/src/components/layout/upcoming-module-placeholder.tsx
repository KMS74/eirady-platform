import { Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/components/ui/card';

export function UpcomingModulePlaceholder({
  navKey,
  phaseLabel,
}: {
  navKey: 'leases' | 'rentSchedules' | 'payments' | 'expenses' | 'reports';
  phaseLabel: string;
}) {
  const tNav = useTranslations('nav');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{tNav(navKey)}</h1>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Clock className="h-6 w-6 text-muted-foreground" />
          </div>
          <h3 className="text-base font-semibold">{tNav(navKey)}</h3>
          <p className="text-sm text-muted-foreground">
            {tNav('comingInPhase')} ({phaseLabel})
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
