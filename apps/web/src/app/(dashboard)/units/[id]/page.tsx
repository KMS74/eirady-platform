'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  DoorOpen,
  Pencil,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';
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
import { useProperties } from '@/features/properties/hooks';
import { useUnitDetail } from '@/features/units/hooks';
import { UnitFormDialog } from '@/features/units/unit-form-dialog';
import { formatCairoDate, formatEgp } from '@/lib/utils';

export default function UnitDetailPage() {
  const params = useParams<{ id: string }>();
  const unitId = params.id;
  const locale = useLocale() as SupportedLocale;
  const tUnits = useTranslations('units');
  const tCommon = useTranslations('common');

  const { data: unit, isLoading, isError, refetch } = useUnitDetail(unitId);
  const propertiesQuery = useProperties({ status: 'ALL', limit: 100 });
  const [editOpen, setEditOpen] = React.useState(false);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !unit) {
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/units"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <BackIcon className="h-3.5 w-3.5" />
            <span>{tCommon('back')}</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              {unit.unitNumber}
            </h1>
            {unit.occupancyStatus === 'OCCUPIED' ? (
              <Badge variant="positive">
                <CheckCircle2 className="h-3 w-3" />
                <span>{tUnits('occupancyStatuses.OCCUPIED')}</span>
              </Badge>
            ) : (
              <Badge variant="warning">
                <DoorOpen className="h-3 w-3" />
                <span>{tUnits('occupancyStatuses.VACANT')}</span>
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {unit.propertyName} • {tUnits(`types.${unit.unitType}`)}
            {unit.floor ? ` • ${tUnits('floor')}: ${unit.floor}` : ''}
            {unit.areaSqm ? ` • ${unit.areaSqm} m²` : ''}
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
          <Pencil className="h-4 w-4" />
          <span>{tCommon('edit')}</span>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{tUnits('leaseHistory')}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {unit.leases.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {tUnits('noLeaseHistory')}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tUnits('currentTenant')}</TableHead>
                  <TableHead>Start</TableHead>
                  <TableHead>End</TableHead>
                  <TableHead>Rent</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {unit.leases.map((lease) => (
                  <TableRow key={lease.id}>
                    <TableCell className="font-medium">
                      {lease.tenantName}
                    </TableCell>
                    <TableCell>
                      {formatCairoDate(lease.startDate, locale)}
                    </TableCell>
                    <TableCell>
                      {formatCairoDate(lease.endDate, locale)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatEgp(lease.monthlyRent, locale)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          lease.status === 'ACTIVE' ? 'positive' : 'neutral'
                        }
                      >
                        {lease.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <UnitFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        properties={propertiesQuery.data?.data ?? []}
        unit={unit}
      />
    </div>
  );
}
