'use client';

import * as React from 'react';
import type { LeaseStatus, SupportedLocale } from '@eirady/shared';
import {
  AlertCircle,
  Eye,
  FileSignature,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LeaseStatusBadge } from '@/components/leases/status-badges';
import { PortfolioLimitBanner } from '@/components/billing/portfolio-limit-banner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { CreateLeaseDialog } from '@/features/leases/create-lease-dialog';
import { DeleteLeaseDialog } from '@/features/leases/delete-lease-dialog';
import { EditLeaseDialog } from '@/features/leases/edit-lease-dialog';
import { useLeases } from '@/features/leases/hooks';
import { useProperties } from '@/features/properties/hooks';
import { usePagination } from '@/hooks/use-pagination';
import { formatCairoDate, formatEgp } from '@/lib/utils';

export default function LeasesPage() {
  const tLeases = useTranslations('leases');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const { page, limit, setPage, setLimit, resetPage } = usePagination();
  const [search, setSearch] = React.useState('');
  const [propertyId, setPropertyId] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<LeaseStatus | ''>('');
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editingLeaseId, setEditingLeaseId] = React.useState<string | null>(
    null,
  );
  const [deletingLeaseId, setDeletingLeaseId] = React.useState<string | null>(
    null,
  );

  const propertiesQuery = useProperties({ status: 'ALL', limit: 100 });
  const leasesQuery = useLeases({
    propertyId: propertyId || undefined,
    status: statusFilter || undefined,
    search: search.trim() || undefined,
    page,
    limit,
  });

  const properties = propertiesQuery.data?.data ?? [];
  const leases = leasesQuery.data?.data ?? [];
  const meta = leasesQuery.data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {tLeases('title')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {tLeases('subtitle')}
          </p>
        </div>

        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>{tLeases('addLease')}</span>
        </Button>
      </div>

      <PortfolioLimitBanner />

      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        <div className="relative sm:col-span-2 md:col-span-1">
          <Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              resetPage();
            }}
            placeholder={tCommon('search')}
            className="ps-9"
          />
        </div>

        <Select
          items={{
            __all__: `${tLeases('property')}: ${tCommon('all')}`,
            ...Object.fromEntries(properties.map((p) => [p.id, p.name])),
          }}
          value={propertyId || '__all__'}
          onValueChange={(v) => {
            setPropertyId(!v || v === '__all__' ? '' : v);
            resetPage();
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">
              {tLeases('property')}: {tCommon('all')}
            </SelectItem>
            {properties.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={{
            __all__: tCommon('all'),
            ACTIVE: tLeases('statuses.ACTIVE'),
            DRAFT: tLeases('statuses.DRAFT'),
            EXPIRED: tLeases('statuses.EXPIRED'),
            TERMINATED: tLeases('statuses.TERMINATED'),
          }}
          value={statusFilter || '__all__'}
          onValueChange={(v) => {
            setStatusFilter(!v || v === '__all__' ? '' : (v as LeaseStatus));
            resetPage();
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">{tCommon('all')}</SelectItem>
            <SelectItem value="ACTIVE">{tLeases('statuses.ACTIVE')}</SelectItem>
            <SelectItem value="DRAFT">{tLeases('statuses.DRAFT')}</SelectItem>
            <SelectItem value="EXPIRED">
              {tLeases('statuses.EXPIRED')}
            </SelectItem>
            <SelectItem value="TERMINATED">
              {tLeases('statuses.TERMINATED')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {leasesQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : leasesQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
            <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void leasesQuery.refetch()}
            >
              {tCommon('retry')}
            </Button>
          </CardContent>
        </Card>
      ) : leases.length === 0 && (meta?.total ?? 0) === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <FileSignature className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">{tLeases('emptyTitle')}</h3>
            <p className="max-w-md text-sm text-muted-foreground">
              {tLeases('emptyDescription')}
            </p>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>{tLeases('addLease')}</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tLeases('tenant')}</TableHead>
                <TableHead>
                  {tLeases('property')} / {tLeases('unit')}
                </TableHead>
                <TableHead>{tLeases('period')}</TableHead>
                <TableHead>{tLeases('monthlyRent')}</TableHead>
                <TableHead>{tLeases('dueOutstanding')}</TableHead>
                <TableHead className="text-end">{tCommon('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody
              className={
                leasesQuery.isPlaceholderData
                  ? 'opacity-60 transition-opacity'
                  : undefined
              }
            >
              {leases.map((lease) => {
                const hasDueArrears = Number(lease.dueToDateOutstanding) > 0;
                const hasCredit = Number(lease.unallocatedCredit) > 0;

                return (
                  <TableRow key={lease.id}>
                    <TableCell>
                      <Link
                        href={`/leases/${lease.id}`}
                        className="font-semibold hover:text-brand hover:underline"
                      >
                        {lease.tenantName}
                      </Link>
                      <div className="mt-1">
                        <LeaseStatusBadge status={lease.status} />
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{lease.unitNumber}</div>
                      <div className="text-xs text-muted-foreground">
                        {lease.propertyName}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs tabular-nums">
                      <div>{formatCairoDate(lease.startDate, locale)}</div>
                      <div className="text-muted-foreground">
                        {locale === 'ar' ? '←' : '→'}{' '}
                        {formatCairoDate(lease.endDate, locale)}
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold tabular-nums">
                      {formatEgp(lease.monthlyRent, locale)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      <div className="flex flex-col gap-1">
                        {hasDueArrears ? (
                          <Badge variant="destructive" className="w-fit">
                            <AlertCircle className="h-3 w-3" />
                            <span>
                              {formatEgp(lease.dueToDateOutstanding, locale)}
                            </span>
                          </Badge>
                        ) : (
                          <span className="text-sm text-emerald-600 dark:text-emerald-400">
                            {formatEgp(0, locale)}
                          </span>
                        )}
                        {hasCredit ? (
                          <span className="text-xs text-emerald-600 dark:text-emerald-400">
                            + {formatEgp(lease.unallocatedCredit, locale)}{' '}
                            ({tLeases('unallocatedCredit')})
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-end">
                      <div className="flex items-center justify-end gap-1">
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={tCommon('edit')}
                                onClick={() => setEditingLeaseId(lease.id)}
                              />
                            }
                          >
                            <Pencil className="h-4 w-4" />
                          </TooltipTrigger>
                          <TooltipContent>{tCommon('edit')}</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                aria-label={tCommon('delete')}
                                onClick={() => setDeletingLeaseId(lease.id)}
                              />
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </TooltipTrigger>
                          <TooltipContent>{tCommon('delete')}</TooltipContent>
                        </Tooltip>
                        <Button
                          render={<Link href={`/leases/${lease.id}`} />}
                          nativeButton={false}
                          variant="outline"
                          size="sm"
                        >
                          <Eye className="h-4 w-4" />
                          <span>{tCommon('view')}</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <DataTablePagination
            meta={meta}
            page={page}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={setLimit}
            isFetching={leasesQuery.isFetching}
          />
        </Card>
      )}

      <CreateLeaseDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(id) => router.push(`/leases/${id}`)}
      />
      <EditLeaseDialog
        open={Boolean(editingLeaseId)}
        onOpenChange={(open) => {
          if (!open) setEditingLeaseId(null);
        }}
        leaseId={editingLeaseId}
      />
      <DeleteLeaseDialog
        open={Boolean(deletingLeaseId)}
        onOpenChange={(open) => {
          if (!open) setDeletingLeaseId(null);
        }}
        leaseId={deletingLeaseId}
      />
    </div>
  );
}
