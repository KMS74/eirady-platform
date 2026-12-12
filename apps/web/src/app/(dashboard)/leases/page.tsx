'use client';

import * as React from 'react';
import type { LeaseStatus, SupportedLocale } from '@pms/shared';
import {
  AlertCircle,
  Eye,
  FileSignature,
  Plus,
  Search,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LeaseStatusBadge } from '@/components/leases/status-badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CreateLeaseDialog } from '@/features/leases/create-lease-dialog';
import { useLeases } from '@/features/leases/hooks';
import { useProperties } from '@/features/properties/hooks';
import { formatCairoDate, formatEgp } from '@/lib/utils';

export default function LeasesPage() {
  const tLeases = useTranslations('leases');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const router = useRouter();

  const [search, setSearch] = React.useState('');
  const [propertyId, setPropertyId] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<LeaseStatus | ''>('');
  const [createOpen, setCreateOpen] = React.useState(false);

  const propertiesQuery = useProperties({ status: 'ALL', limit: 100 });
  const leasesQuery = useLeases({
    propertyId: propertyId || undefined,
    status: statusFilter || undefined,
    search: search.trim() || undefined,
    limit: 50,
  });

  const properties = propertiesQuery.data?.data ?? [];
  const leases = leasesQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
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

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tCommon('search')}
            className="ps-9"
          />
        </div>

        <NativeSelect
          value={propertyId}
          onChange={(e) => setPropertyId(e.target.value)}
        >
          <option value="">
            {tLeases('property')}: {tCommon('all')}
          </option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as LeaseStatus | '')}
        >
          <option value="">{tCommon('all')}</option>
          <option value="ACTIVE">{tLeases('statuses.ACTIVE')}</option>
          <option value="DRAFT">{tLeases('statuses.DRAFT')}</option>
          <option value="EXPIRED">{tLeases('statuses.EXPIRED')}</option>
          <option value="TERMINATED">{tLeases('statuses.TERMINATED')}</option>
        </NativeSelect>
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
      ) : leases.length === 0 ? (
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
        <Card>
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
                <TableHead>{tCommon('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leases.map((lease) => {
                const hasDueArrears = Number(lease.dueToDateOutstanding) > 0;
                const hasCredit = Number(lease.unallocatedCredit) > 0;

                return (
                  <TableRow key={lease.id}>
                    <TableCell>
                      <Link
                        href={`/leases/${lease.id}`}
                        className="font-semibold hover:text-primary hover:underline"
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
                    <TableCell className="text-xs tabular-nums">
                      <div>{formatCairoDate(lease.startDate, locale)}</div>
                      <div className="text-muted-foreground">
                        → {formatCairoDate(lease.endDate, locale)}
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
                          <span className="text-sm text-emerald-700">
                            {formatEgp(0, locale)}
                          </span>
                        )}
                        {hasCredit ? (
                          <span className="text-xs text-emerald-700">
                            + {formatEgp(lease.unallocatedCredit, locale)}{' '}
                            ({tLeases('unallocatedCredit')})
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/leases/${lease.id}`}>
                          <Eye className="h-4 w-4" />
                          <span>{tCommon('view')}</span>
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      <CreateLeaseDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(id) => router.push(`/leases/${id}`)}
      />
    </div>
  );
}
