'use client';

import * as React from 'react';
import type { SupportedLocale, UnitDto } from '@pms/shared';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  DoorOpen,
  Eye,
  Pencil,
  Plus,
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
import { usePropertyDetail } from '@/features/properties/hooks';
import { PropertyFormDialog } from '@/features/properties/property-form-dialog';
import { UnitFormDialog } from '@/features/units/unit-form-dialog';
import { formatEgp } from '@/lib/utils';

export default function PropertyDetailPage() {
  const params = useParams<{ id: string }>();
  const propertyId = params.id;
  const locale = useLocale() as SupportedLocale;
  const tProp = useTranslations('properties');
  const tUnits = useTranslations('units');
  const tCommon = useTranslations('common');

  const { data: property, isLoading, isError, refetch } =
    usePropertyDetail(propertyId);

  const [editPropertyOpen, setEditPropertyOpen] = React.useState(false);
  const [unitDialogOpen, setUnitDialogOpen] = React.useState(false);
  const [editingUnit, setEditingUnit] = React.useState<UnitDto | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !property) {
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
  const fin = property.financialSummary;
  const netNumeric = Number(fin.netCashFlowCurrentMonth);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/properties"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <BackIcon className="h-3.5 w-3.5" />
            <span>{tCommon('back')}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight">
              {property.name}
            </h1>
            <Badge
              variant={property.status === 'ACTIVE' ? 'positive' : 'neutral'}
            >
              {tProp(`statuses.${property.status}`)}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {tProp(`types.${property.propertyType}`)} • {property.city}
            {property.district ? ` (${property.district})` : ''} —{' '}
            {property.address}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditPropertyOpen(true)}
          >
            <Pencil className="h-4 w-4" />
            <span>{tCommon('edit')}</span>
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditingUnit(null);
              setUnitDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>{tUnits('addUnit')}</span>
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground">
          {tProp('financialSummary.title')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                {tProp('financialSummary.expectedRent')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="font-display text-lg font-bold tabular-nums">
                {formatEgp(fin.expectedRentCurrentMonth, locale)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                {tProp('financialSummary.collectedRent')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="font-display text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatEgp(fin.collectedRentCurrentMonth, locale)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                {tProp('financialSummary.outstandingRent')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={
                  Number(fin.outstandingRentTotal) > 0
                    ? 'font-display text-lg font-bold text-red-600 dark:text-red-400 tabular-nums'
                    : 'font-display text-lg font-bold tabular-nums'
                }
              >
                {formatEgp(fin.outstandingRentTotal, locale)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                {tProp('financialSummary.expenses')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="font-display text-lg font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {formatEgp(fin.expensesCurrentMonth, locale)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                {tProp('financialSummary.netCashFlow')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className={
                  netNumeric < 0
                    ? 'font-display text-lg font-bold text-red-600 dark:text-red-400 tabular-nums'
                    : 'font-display text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums'
                }
              >
                {formatEgp(fin.netCashFlowCurrentMonth, locale)}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">{tUnits('title')}</CardTitle>
          <span className="text-xs text-muted-foreground tabular-nums">
            {tProp('occupiedOfTotal', {
              occupied: property.occupiedUnitsCount,
              total: property.totalUnitsCount,
            })}
          </span>
        </CardHeader>
        <CardContent className="p-0">
          {property.units.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <DoorOpen className="h-7 w-7 text-muted-foreground" />
              <p className="text-sm font-medium">{tUnits('emptyTitle')}</p>
              <p className="text-xs text-muted-foreground">
                {tUnits('emptyDescription')}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tUnits('unitNumber')}</TableHead>
                  <TableHead>{tUnits('unitType')}</TableHead>
                  <TableHead>{tUnits('floor')}</TableHead>
                  <TableHead>{tUnits('occupancy')}</TableHead>
                  <TableHead>{tUnits('currentTenant')}</TableHead>
                  <TableHead className="text-end">
                    {tCommon('actions')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {property.units.map((unit) => (
                  <TableRow key={unit.id}>
                    <TableCell className="font-semibold">
                      <Link
                        href={`/units/${unit.id}`}
                        className="hover:text-brand hover:underline"
                      >
                        {unit.unitNumber}
                      </Link>
                    </TableCell>
                    <TableCell>{tUnits(`types.${unit.unitType}`)}</TableCell>
                    <TableCell>{unit.floor ?? '—'}</TableCell>
                    <TableCell>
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
                    </TableCell>
                    <TableCell>
                      {unit.activeLease ? unit.activeLease.tenantName : '—'}
                    </TableCell>
                    <TableCell className="text-end">
                      <div className="flex items-center justify-end gap-1">
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/units/${unit.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingUnit(unit);
                            setUnitDialogOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <PropertyFormDialog
        open={editPropertyOpen}
        onOpenChange={setEditPropertyOpen}
        property={property}
      />

      <UnitFormDialog
        open={unitDialogOpen}
        onOpenChange={setUnitDialogOpen}
        properties={[property]}
        defaultPropertyId={property.id}
        unit={editingUnit}
      />
    </div>
  );
}
