'use client';

import * as React from 'react';
import {
  MaintenanceStatus,
  PlanCode,
  type MaintenancePriority as MaintenancePriorityValue,
  type MaintenanceStatus as MaintenanceStatusValue,
  type SupportedLocale,
} from '@eirady/shared';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Wrench,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { UpgradeGate } from '@/components/billing/upgrade-gate';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTablePagination } from '@/components/ui/data-table-pagination';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useEntitlements } from '@/features/billing/hooks';
import { CreateMaintenanceDialog } from '@/features/maintenance/create-maintenance-dialog';
import { useMaintenanceList } from '@/features/maintenance/hooks';
import {
  MAINTENANCE_PRIORITIES,
  MaintenanceCategoryBadge,
  MaintenancePriorityBadge,
  MaintenanceStatusBadge,
} from '@/features/maintenance/maintenance-badges';
import { useProperties } from '@/features/properties/hooks';
import { usePagination } from '@/hooks/use-pagination';
import { openUpgradeDialog } from '@/lib/billing/upgrade-events';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';

const PAGE_SIZE_CHOICES = [6, 12, 24, 36] as const;

type StatusTab = 'ALL' | MaintenanceStatusValue;

export default function MaintenancePage() {
  const t = useTranslations('maintenance');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialStatus = React.useMemo<StatusTab>(() => {
    const raw = searchParams.get('status');
    if (
      raw === MaintenanceStatus.OPEN ||
      raw === MaintenanceStatus.IN_PROGRESS ||
      raw === MaintenanceStatus.RESOLVED ||
      raw === MaintenanceStatus.CANCELED
    ) {
      return raw;
    }
    return 'ALL';
  }, [searchParams]);

  const [statusTab, setStatusTab] = React.useState<StatusTab>(initialStatus);
  const [propertyId, setPropertyId] = React.useState('');
  const [priority, setPriority] = React.useState<string>('ALL');
  const [search, setSearch] = React.useState('');
  const [createOpen, setCreateOpen] = React.useState(false);

  const { page, limit, setPage, setLimit, resetPage } = usePagination({
    defaultLimit: 12,
    allowedLimits: PAGE_SIZE_CHOICES,
  });

  const entitlements = useEntitlements();
  const propertiesQuery = useProperties({ status: 'ACTIVE', limit: 100 });
  const listQuery = useMaintenanceList({
    status: statusTab === 'ALL' ? undefined : statusTab,
    propertyId: propertyId || undefined,
    priority:
      priority === 'ALL' ? undefined : (priority as MaintenancePriorityValue),
    search: search.trim() || undefined,
    page,
    limit,
  });

  const canUseMaintenance = entitlements.data?.features.maintenance ?? false;
  const currentPlan = entitlements.data?.effectivePlan ?? PlanCode.FREE;
  const summary = listQuery.data?.summary;
  const totalAny =
    (summary?.openCount ?? 0) +
    (summary?.inProgressCount ?? 0) +
    (summary?.resolvedCount ?? 0) +
    (summary?.canceledCount ?? 0);

  if (entitlements.isLoading || listQuery.isLoading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  // Soft-downgrade friendly: show UpgradeGate only when on FREE and zero historical tickets exist
  if (!canUseMaintenance && totalAny === 0) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {t('pageTitle')}
          </h1>
          <p className="text-sm text-muted-foreground">{t('pageSubtitle')}</p>
        </div>
        <UpgradeGate
          feature="maintenance"
          currentPlan={currentPlan}
          requiredPlan={PlanCode.STARTER}
          title={t('upgradeGate.title')}
          description={t('upgradeGate.description')}
        />
      </div>
    );
  }

  const handleOpenCreate = () => {
    if (!canUseMaintenance) {
      openUpgradeDialog({
        entitlement: {
          feature: 'maintenance',
          currentPlan,
          requiredPlan: PlanCode.STARTER,
        },
      });
      return;
    }
    setCreateOpen(true);
  };

  const propertyItems = {
    __ALL__: t('allProperties'),
    ...Object.fromEntries(
      (propertiesQuery.data?.data ?? []).map((p) => [p.id, p.name]),
    ),
  };

  const priorityItems = {
    ALL: t('allPriorities'),
    ...Object.fromEntries(
      MAINTENANCE_PRIORITIES.map((p) => [p, t(`priorities.${p}`)]),
    ),
  };

  const statusTabs: Array<{ key: StatusTab; label: string; count: number }> = [
    { key: 'ALL', label: t('statusTabs.ALL'), count: totalAny },
    {
      key: MaintenanceStatus.OPEN,
      label: t('statuses.OPEN'),
      count: summary?.openCount ?? 0,
    },
    {
      key: MaintenanceStatus.IN_PROGRESS,
      label: t('statuses.IN_PROGRESS'),
      count: summary?.inProgressCount ?? 0,
    },
    {
      key: MaintenanceStatus.RESOLVED,
      label: t('statuses.RESOLVED'),
      count: summary?.resolvedCount ?? 0,
    },
    {
      key: MaintenanceStatus.CANCELED,
      label: t('statuses.CANCELED'),
      count: summary?.canceledCount ?? 0,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {t('pageTitle')}
          </h1>
          <p className="text-sm text-muted-foreground">{t('pageSubtitle')}</p>
        </div>

        <Button type="button" size="sm" onClick={handleOpenCreate}>
          <Plus className="size-4" />
          <span>{t('newTicketCta')}</span>
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-1.5">
            <CardTitle className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Clock className="size-3.5 text-amber-500" />
              <span>{t('kpiOpen')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-2xl font-bold tabular-nums">
            {summary?.openCount ?? 0}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1.5">
            <CardTitle className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <AlertOctagon className="size-3.5 text-destructive" />
              <span>{t('kpiUrgent')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-2xl font-bold text-destructive tabular-nums">
            {summary?.urgentCount ?? 0}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1.5">
            <CardTitle className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Wrench className="size-3.5 text-sky-500" />
              <span>{t('kpiInProgress')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-2xl font-bold tabular-nums">
            {summary?.inProgressCount ?? 0}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1.5">
            <CardTitle className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <CheckCircle2 className="size-3.5 text-brand" />
              <span>{t('kpiResolvedSpend')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-2xl font-bold tabular-nums">
            {formatEgp(summary?.totalActualCost ?? '0.00', locale)}
          </CardContent>
        </Card>
      </div>

      {/* Status Tabs & Filters */}
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-wrap gap-1.5">
            {statusTabs.map((tab) => {
              const active = statusTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusTab(tab.key);
                    resetPage();
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors',
                    active
                      ? 'border-brand bg-brand text-brand-foreground'
                      : 'border-border bg-card text-muted-foreground hover:border-brand/40 hover:text-foreground',
                  )}
                >
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px] tabular-nums',
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  resetPage();
                }}
                placeholder={t('searchPlaceholder')}
                className="h-9 ps-9 text-xs"
              />
            </div>

            <Select
              items={propertyItems}
              value={propertyId || '__ALL__'}
              onValueChange={(val) => {
                setPropertyId(!val || val === '__ALL__' ? '' : val);
                resetPage();
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(propertyItems).map(([id, name]) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              items={priorityItems}
              value={priority}
              onValueChange={(val) => {
                setPriority(val ?? 'ALL');
                resetPage();
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(priorityItems).map(([k, label]) => (
                  <SelectItem key={k} value={k}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tickets Table */}
      <Card>
        <CardContent className="p-0">
          {!listQuery.data || listQuery.data.data.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <Wrench className="size-8 text-muted-foreground/60" />
              <p className="text-sm font-medium text-foreground">
                {t('emptyTitle')}
              </p>
              <p className="max-w-md text-xs text-muted-foreground">
                {t('emptySubtitle')}
              </p>
              <Button type="button" size="sm" onClick={handleOpenCreate}>
                <Plus className="size-4" />
                <span>{t('newTicketCta')}</span>
              </Button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('tableTitle')}</TableHead>
                      <TableHead>{t('tableLocation')}</TableHead>
                      <TableHead>{t('categoryLabel')}</TableHead>
                      <TableHead>{t('priorityLabel')}</TableHead>
                      <TableHead>{t('tableStatus')}</TableHead>
                      <TableHead>{t('tableCost')}</TableHead>
                      <TableHead>{t('reportedAtLabel')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {listQuery.data.data.map((ticket) => (
                      <TableRow
                        key={ticket.id}
                        className="cursor-pointer hover:bg-muted/40"
                        onClick={() => router.push(`/maintenance/${ticket.id}`)}
                      >
                        <TableCell className="max-w-[240px]">
                          <Link
                            href={`/maintenance/${ticket.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="block truncate font-semibold text-foreground hover:text-brand"
                          >
                            {ticket.title}
                          </Link>
                          {ticket.vendor ? (
                            <span className="text-[11px] text-muted-foreground">
                              {ticket.vendor}
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-medium">
                            <bdi>{ticket.propertyName}</bdi>
                          </div>
                          <div className="text-muted-foreground">
                            {ticket.unitNumber ? (
                              <bdi>{ticket.unitNumber}</bdi>
                            ) : (
                              t('buildingWideOption')
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <MaintenanceCategoryBadge
                            category={ticket.category}
                          />
                        </TableCell>
                        <TableCell>
                          <MaintenancePriorityBadge
                            priority={ticket.priority}
                          />
                        </TableCell>
                        <TableCell>
                          <MaintenanceStatusBadge status={ticket.status} />
                        </TableCell>
                        <TableCell className="text-xs font-semibold tabular-nums">
                          {ticket.actualCost
                            ? formatEgp(ticket.actualCost, locale)
                            : ticket.estimatedCost
                              ? `~ ${formatEgp(ticket.estimatedCost, locale)}`
                              : '—'}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                          {formatCairoDate(ticket.reportedAt, locale)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="border-t border-border/60 p-3">
                <DataTablePagination
                  meta={listQuery.data.meta}
                  page={page}
                  limit={limit}
                  onPageChange={setPage}
                  onLimitChange={setLimit}
                  isFetching={listQuery.isFetching}
                  pageSizeOptions={PAGE_SIZE_CHOICES}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <CreateMaintenanceDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(created) => router.push(`/maintenance/${created.id}`)}
      />
    </div>
  );
}
