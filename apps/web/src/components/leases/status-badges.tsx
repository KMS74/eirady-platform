'use client';

import type { LeaseStatus, RentScheduleStatus } from '@eirady/shared';
import {
  AlertTriangle,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileEdit,
  XCircle,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';

export function LeaseStatusBadge({ status }: { status: LeaseStatus }) {
  const t = useTranslations('leases.statuses');

  switch (status) {
    case 'ACTIVE':
      return (
        <Badge variant="positive">
          <CheckCircle2 className="h-3 w-3" />
          <span>{t('ACTIVE')}</span>
        </Badge>
      );
    case 'DRAFT':
      return (
        <Badge variant="warning">
          <FileEdit className="h-3 w-3" />
          <span>{t('DRAFT')}</span>
        </Badge>
      );
    case 'TERMINATED':
      return (
        <Badge variant="destructive">
          <XCircle className="h-3 w-3" />
          <span>{t('TERMINATED')}</span>
        </Badge>
      );
    case 'EXPIRED':
    default:
      return (
        <Badge variant="neutral">
          <Clock className="h-3 w-3" />
          <span>{t('EXPIRED')}</span>
        </Badge>
      );
  }
}

export function RentScheduleStatusBadge({
  status,
  isOverdueRemainder = false,
}: {
  status: RentScheduleStatus;
  isOverdueRemainder?: boolean;
}) {
  const t = useTranslations('rentSchedules');

  const primaryBadge = (() => {
    switch (status) {
      case 'PAID':
        return (
          <Badge variant="positive">
            <CheckCircle2 className="h-3 w-3" />
            <span>{t('statuses.PAID')}</span>
          </Badge>
        );
      case 'PARTIALLY_PAID':
        return (
          <Badge variant="warning">
            <Clock className="h-3 w-3" />
            <span>{t('statuses.PARTIALLY_PAID')}</span>
          </Badge>
        );
      case 'OVERDUE':
        return (
          <Badge variant="destructive">
            <AlertTriangle className="h-3 w-3" />
            <span>{t('statuses.OVERDUE')}</span>
          </Badge>
        );
      case 'DUE':
        return (
          <Badge variant="warning">
            <CalendarClock className="h-3 w-3" />
            <span>{t('statuses.DUE')}</span>
          </Badge>
        );
      case 'VOIDED':
        return (
          <Badge variant="neutral">
            <Ban className="h-3 w-3" />
            <span>{t('statuses.VOIDED')}</span>
          </Badge>
        );
      case 'UPCOMING':
      default:
        return (
          <Badge variant="neutral">
            <CalendarClock className="h-3 w-3" />
            <span>{t('statuses.UPCOMING')}</span>
          </Badge>
        );
    }
  })();

  if (status === 'PARTIALLY_PAID' && isOverdueRemainder) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {primaryBadge}
        <Badge variant="destructive">
          <AlertTriangle className="h-3 w-3" />
          <span>{t('overdueRemainder')}</span>
        </Badge>
      </div>
    );
  }

  return primaryBadge;
}
