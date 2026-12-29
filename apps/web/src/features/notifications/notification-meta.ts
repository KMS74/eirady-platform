import {
  NotificationCategory,
  NotificationType,
  type NotificationDto,
} from '@eirady/shared';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  CreditCard,
  Hourglass,
  ShieldAlert,
  TrendingUp,
  XCircle,
  type LucideIcon,
} from 'lucide-react';

export type NotificationSeverity = 'danger' | 'warning' | 'success' | 'info';

export type NotificationActionKey =
  | 'openOverdue'
  | 'openDueToday'
  | 'openUpcoming'
  | 'openLease'
  | 'viewInvoice'
  | 'manageBilling';

export interface NotificationVisualMeta {
  category: NotificationCategory;
  severity: NotificationSeverity;
  icon: LucideIcon;
  iconContainerClass: string;
  accentBarClass: string;
  href: string;
  actionKey: NotificationActionKey;
}

const META_BY_TYPE: Record<NotificationType, NotificationVisualMeta> = {
  [NotificationType.RENT_OVERDUE]: {
    category: NotificationCategory.RENT,
    severity: 'danger',
    icon: AlertTriangle,
    iconContainerClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
    accentBarClass: 'border-s-red-500',
    href: '/rent-schedules?overdueOnly=true',
    actionKey: 'openOverdue',
  },
  [NotificationType.RENT_DUE_TODAY]: {
    category: NotificationCategory.RENT,
    severity: 'warning',
    icon: Clock,
    iconContainerClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
    accentBarClass: 'border-s-amber-500',
    href: '/rent-schedules?status=DUE',
    actionKey: 'openDueToday',
  },
  [NotificationType.RENT_DUE_SOON]: {
    category: NotificationCategory.RENT,
    severity: 'info',
    icon: CalendarClock,
    iconContainerClass: 'bg-brand-subtle text-brand',
    accentBarClass: 'border-s-brand',
    href: '/rent-schedules?status=UPCOMING',
    actionKey: 'openUpcoming',
  },
  [NotificationType.RENT_ESCALATION_UPCOMING]: {
    category: NotificationCategory.RENT,
    severity: 'info',
    icon: TrendingUp,
    iconContainerClass: 'bg-brand-subtle text-brand',
    accentBarClass: 'border-s-brand',
    href: '/leases',
    actionKey: 'openLease',
  },
  [NotificationType.INSPECTION_TENANT_SIGNED]: {
    category: NotificationCategory.RENT,
    severity: 'success',
    icon: CheckCircle2,
    iconContainerClass:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
    accentBarClass: 'border-s-emerald-500',
    href: '/leases',
    actionKey: 'openLease',
  },
  [NotificationType.SUBSCRIPTION_PAYMENT_SUCCEEDED]: {
    category: NotificationCategory.BILLING,
    severity: 'success',
    icon: CheckCircle2,
    iconContainerClass:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
    accentBarClass: 'border-s-emerald-500',
    href: '/settings?tab=billing',
    actionKey: 'viewInvoice',
  },
  [NotificationType.SUBSCRIPTION_TRIAL_ENDING]: {
    category: NotificationCategory.BILLING,
    severity: 'warning',
    icon: Hourglass,
    iconContainerClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
    accentBarClass: 'border-s-amber-500',
    href: '/settings?tab=billing',
    actionKey: 'manageBilling',
  },
  [NotificationType.SUBSCRIPTION_RENEWAL_DUE]: {
    category: NotificationCategory.BILLING,
    severity: 'warning',
    icon: CreditCard,
    iconContainerClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
    accentBarClass: 'border-s-amber-500',
    href: '/settings?tab=billing',
    actionKey: 'manageBilling',
  },
  [NotificationType.SUBSCRIPTION_PAST_DUE]: {
    category: NotificationCategory.BILLING,
    severity: 'danger',
    icon: ShieldAlert,
    iconContainerClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
    accentBarClass: 'border-s-red-500',
    href: '/settings?tab=billing',
    actionKey: 'manageBilling',
  },
  [NotificationType.SUBSCRIPTION_TRIAL_EXPIRED]: {
    category: NotificationCategory.BILLING,
    severity: 'danger',
    icon: XCircle,
    iconContainerClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
    accentBarClass: 'border-s-red-500',
    href: '/settings?tab=billing',
    actionKey: 'manageBilling',
  },
  [NotificationType.SUBSCRIPTION_EXPIRED]: {
    category: NotificationCategory.BILLING,
    severity: 'danger',
    icon: XCircle,
    iconContainerClass: 'bg-red-500/15 text-red-600 dark:text-red-400',
    accentBarClass: 'border-s-red-500',
    href: '/settings?tab=billing',
    actionKey: 'manageBilling',
  },
};

export function getNotificationMeta(
  item: NotificationDto,
): NotificationVisualMeta {
  const base =
    META_BY_TYPE[item.type] ??
    (item.entityType === 'BILLING_INVOICE'
      ? META_BY_TYPE[NotificationType.SUBSCRIPTION_PAYMENT_SUCCEEDED]
      : item.entityType === 'SUBSCRIPTION'
        ? META_BY_TYPE[NotificationType.SUBSCRIPTION_RENEWAL_DUE]
        : META_BY_TYPE[NotificationType.RENT_DUE_SOON]);

  if (item.entityType === 'TRIAL_EXTENSION_REQUEST') {
    return {
      ...base,
      href: '/settings?tab=billing',
      actionKey: 'manageBilling',
    };
  }

  if (
    item.type === NotificationType.INSPECTION_TENANT_SIGNED &&
    item.entityType === 'LEASE' &&
    item.entityId
  ) {
    return {
      ...base,
      href: `/leases/${item.entityId}?tab=inspections`,
    };
  }

  if (
    item.type === NotificationType.RENT_ESCALATION_UPCOMING &&
    item.entityType === 'LEASE' &&
    item.entityId
  ) {
    return {
      ...base,
      href: `/leases/${item.entityId}`,
    };
  }

  if (
    (item.type === NotificationType.SUBSCRIPTION_PAYMENT_SUCCEEDED ||
      item.entityType === 'BILLING_INVOICE') &&
    item.entityId
  ) {
    return {
      ...base,
      href: `/billing/invoices/${item.entityId}`,
    };
  }

  return base;
}

export type NotificationDateGroupKey = 'today' | 'yesterday' | 'earlier';

export interface NotificationDateGroup {
  key: NotificationDateGroupKey;
  items: NotificationDto[];
}

function getCairoDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function groupNotificationsByDate(
  items: readonly NotificationDto[],
): NotificationDateGroup[] {
  if (items.length === 0) {
    return [];
  }

  const now = new Date();
  const todayKey = getCairoDateKey(now);
  const yesterdayKey = getCairoDateKey(new Date(now.getTime() - 86_400_000));

  const buckets: Record<NotificationDateGroupKey, NotificationDto[]> = {
    today: [],
    yesterday: [],
    earlier: [],
  };

  for (const item of items) {
    const parsed = new Date(item.createdAt);
    const key = Number.isNaN(parsed.getTime()) ? '' : getCairoDateKey(parsed);
    if (key === todayKey) {
      buckets.today.push(item);
    } else if (key === yesterdayKey) {
      buckets.yesterday.push(item);
    } else {
      buckets.earlier.push(item);
    }
  }

  const order: NotificationDateGroupKey[] = ['today', 'yesterday', 'earlier'];
  return order
    .filter((key) => buckets[key].length > 0)
    .map((key) => ({ key, items: buckets[key] }));
}
