'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Pencil,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { LeaseStatusBadge } from '@/components/leases/status-badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useTenantDetail } from '@/features/tenants/hooks';
import { TenantFormDialog } from '@/features/tenants/tenant-form-dialog';
import { formatCairoDate, formatEgp } from '@/lib/utils';

export default function TenantDetailPage() {
  const params = useParams<{ id: string }>();
  const tenantId = params.id;
  const locale = useLocale() as SupportedLocale;
  const tTenants = useTranslations('tenants');
  const tUnits = useTranslations('units');
  const tLeases = useTranslations('leases');
  const tProp = useTranslations('properties');
  const tCommon = useTranslations('common');

  const { data: tenant, isLoading, isError, refetch } =
    useTenantDetail(tenantId);
  const [editOpen, setEditOpen] = React.useState(false);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !tenant) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
          <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            {tCommon('retry')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const BackIcon = locale === 'ar' ? ArrowRight : ArrowLeft;
  const hasArrears = Number(tenant.outstandingBalance) > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/tenants"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <BackIcon className="h-3.5 w-3.5" />
            <span>{tCommon('back')}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight">
              {tenant.fullName}
            </h1>
            {hasArrears ? (
              <Badge variant="destructive">
                <AlertCircle className="h-3 w-3" />
                <span>{formatEgp(tenant.outstandingBalance, locale)}</span>
              </Badge>
            ) : (
              <Badge variant="positive">
                <CheckCircle2 className="h-3 w-3" />
                <span>{formatEgp(tenant.outstandingBalance, locale)}</span>
              </Badge>
            )}
          </div>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted-foreground">
            <span dir="ltr" className="inline-block tabular-nums">
              {tenant.phone}
            </span>
            {tenant.email ? (
              <>
                <span aria-hidden>•</span>
                <span dir="ltr" className="inline-block">
                  {tenant.email}
                </span>
              </>
            ) : null}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => setEditOpen(true)}
        >
          <Pencil className="h-4 w-4" />
          <span>{tCommon('edit')}</span>
        </Button>
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="text-base">
            {tTenants('leaseHistory')}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {tenant.leases.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {tTenants('noLeases')}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tUnits('property')}</TableHead>
                  <TableHead>{tUnits('unitNumber')}</TableHead>
                  <TableHead>{tLeases('startDate')}</TableHead>
                  <TableHead>{tLeases('endDate')}</TableHead>
                  <TableHead>{tLeases('monthlyRent')}</TableHead>
                  <TableHead>{tProp('status')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenant.leases.map((lease) => (
                  <TableRow key={lease.id}>
                    <TableCell>{lease.propertyName}</TableCell>
                    <TableCell className="font-semibold">
                      <Link
                        href={`/leases/${lease.id}`}
                        className="hover:text-brand hover:underline"
                      >
                        {lease.unitNumber}
                      </Link>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatCairoDate(lease.startDate, locale)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatCairoDate(lease.endDate, locale)}
                    </TableCell>
                    <TableCell className="font-medium tabular-nums">
                      {formatEgp(lease.monthlyRent, locale)}
                    </TableCell>
                    <TableCell>
                      <LeaseStatusBadge status={lease.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <TenantFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        tenant={tenant}
      />
    </div>
  );
}
