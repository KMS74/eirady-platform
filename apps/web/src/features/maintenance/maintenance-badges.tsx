'use client';

import {
  CostBearer,
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceStatus,
  type CostBearer as CostBearerValue,
  type MaintenanceCategory as MaintenanceCategoryValue,
  type MaintenancePriority as MaintenancePriorityValue,
  type MaintenanceStatus as MaintenanceStatusValue,
} from '@eirady/shared';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function MaintenanceStatusBadge({
  status,
  className,
}: {
  status: MaintenanceStatusValue;
  className?: string;
}) {
  const t = useTranslations('maintenance');

  const config: Record<
    MaintenanceStatusValue,
    { icon: React.ComponentType<{ className?: string }>; cls: string }
  > = {
    [MaintenanceStatus.OPEN]: {
      icon: Clock,
      cls: 'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-200',
    },
    [MaintenanceStatus.IN_PROGRESS]: {
      icon: Wrench,
      cls: 'border-sky-500/35 bg-sky-500/12 text-sky-800 dark:text-sky-200',
    },
    [MaintenanceStatus.RESOLVED]: {
      icon: CheckCircle2,
      cls: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
    },
    [MaintenanceStatus.CANCELED]: {
      icon: XCircle,
      cls: 'border-border bg-muted text-muted-foreground',
    },
  };

  const { icon: Icon, cls } = config[status];
  return (
    <Badge variant="neutral" className={cn('gap-1 text-[11px]', cls, className)}>
      <Icon className="size-3" />
      <span>{t(`statuses.${status}`)}</span>
    </Badge>
  );
}

export function MaintenancePriorityBadge({
  priority,
  className,
}: {
  priority: MaintenancePriorityValue;
  className?: string;
}) {
  const t = useTranslations('maintenance');

  const clsMap: Record<MaintenancePriorityValue, string> = {
    [MaintenancePriority.LOW]:
      'border-border bg-muted/60 text-muted-foreground',
    [MaintenancePriority.MEDIUM]:
      'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    [MaintenancePriority.HIGH]:
      'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-200',
    [MaintenancePriority.URGENT]:
      'border-red-500/40 bg-red-500/15 text-red-700 dark:text-red-300',
  };

  return (
    <Badge
      variant="neutral"
      className={cn('gap-1 text-[11px]', clsMap[priority], className)}
    >
      {priority === MaintenancePriority.URGENT ? (
        <AlertOctagon className="size-3" />
      ) : null}
      <span>{t(`priorities.${priority}`)}</span>
    </Badge>
  );
}

export function MaintenanceCategoryBadge({
  category,
  className,
}: {
  category: MaintenanceCategoryValue;
  className?: string;
}) {
  const t = useTranslations('maintenance');
  return (
    <Badge variant="neutral" className={cn('text-[11px]', className)}>
      {t(`categories.${category}`)}
    </Badge>
  );
}

export function CostBearerBadge({
  costBearer,
  className,
}: {
  costBearer: CostBearerValue;
  className?: string;
}) {
  const t = useTranslations('maintenance');
  return (
    <Badge variant="neutral" className={cn('text-[11px]', className)}>
      {t(`costBearers.${costBearer}`)}
    </Badge>
  );
}

export const MAINTENANCE_CATEGORIES: readonly MaintenanceCategoryValue[] = [
  MaintenanceCategory.PLUMBING,
  MaintenanceCategory.ELECTRICAL,
  MaintenanceCategory.AC,
  MaintenanceCategory.CARPENTRY,
  MaintenanceCategory.PAINTING,
  MaintenanceCategory.APPLIANCES,
  MaintenanceCategory.CLEANING,
  MaintenanceCategory.OTHER,
];

export const MAINTENANCE_PRIORITIES: readonly MaintenancePriorityValue[] = [
  MaintenancePriority.LOW,
  MaintenancePriority.MEDIUM,
  MaintenancePriority.HIGH,
  MaintenancePriority.URGENT,
];

export const MAINTENANCE_COST_BEARERS: readonly CostBearerValue[] = [
  CostBearer.OWNER,
  CostBearer.TENANT,
  CostBearer.SHARED,
  CostBearer.UNDECIDED,
];
