'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import {
  AlertCircle,
  ArrowUpLeft,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  DoorOpen,
  FileSignature,
  Plus,
  Users,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useLeases } from '@/features/leases/hooks';
import { useProperties } from '@/features/properties/hooks';
import { PropertyFormDialog } from '@/features/properties/property-form-dialog';
import { useTenants } from '@/features/tenants/hooks';
import { TenantFormDialog } from '@/features/tenants/tenant-form-dialog';
import { useUnits } from '@/features/units/hooks';
import { UnitFormDialog } from '@/features/units/unit-form-dialog';
import { formatEgp } from '@/lib/utils';

export default function DashboardOverviewPage() {
  const t = useTranslations('dashboard');
  const tProp = useTranslations('properties');
  const tNav = useTranslations('nav');
  const locale = useLocale() as SupportedLocale;
  const ArrowCorner = locale === 'ar' ? ArrowUpLeft : ArrowUpRight;

  const propertiesQuery = useProperties({ status: 'ACTIVE', limit: 100 });
  const unitsQuery = useUnits({ limit: 100 });
  const tenantsQuery = useTenants({ limit: 100 });
  const activeLeasesQuery = useLeases({ status: 'ACTIVE', limit: 100 });

  const [propertyDialogOpen, setPropertyDialogOpen] = React.useState(false);
  const [unitDialogOpen, setUnitDialogOpen] = React.useState(false);
  const [tenantDialogOpen, setTenantDialogOpen] = React.useState(false);

  const isLoading =
    propertiesQuery.isLoading ||
    unitsQuery.isLoading ||
    tenantsQuery.isLoading ||
    activeLeasesQuery.isLoading;

  const activeProperties = propertiesQuery.data?.data ?? [];
  const totalProperties = propertiesQuery.data?.meta.total ?? 0;
  const activeLeasesCount = activeLeasesQuery.data?.meta.total ?? 0;

  let totalUnits = 0;
  let occupiedUnits = 0;
  let vacantUnits = 0;
  for (const prop of activeProperties) {
    totalUnits += prop.totalUnitsCount;
    occupiedUnits += prop.occupiedUnitsCount;
    vacantUnits += prop.vacantUnitsCount;
  }

  const occupancyRate =
    totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

  const totalTenants = tenantsQuery.data?.meta.total ?? 0;
  const totalOutstanding = (tenantsQuery.data?.data ?? []).reduce(
    (acc, tenant) => acc + Number(tenant.outstandingBalance || 0),
    0,
  );

  return (
    <div className="space-y-8">
      {/* Page Title & Primary Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {t('title')}
          </h1>
          <p className="text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => setPropertyDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>{t('addProperty')}</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={activeProperties.length === 0}
            onClick={() => setUnitDialogOpen(true)}
          >
            <Plus className="h-4 w-4" />
            <span>{t('addUnit')}</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setTenantDialogOpen(true)}
          >
            <Plus className="h-4 w-4" />
            <span>{t('addTenant')}</span>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-28 w-full rounded-xl" />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Architectural Lead Financial & Occupancy Band */}
          <Card className="overflow-hidden border-border">
            <div className="grid divide-y divide-border lg:grid-cols-12 lg:divide-x lg:divide-y-0 rtl:lg:divide-x-reverse">
              <div className="flex flex-col justify-between p-6 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">
                    {t('outstandingRent')}
                  </span>
                  <Link
                    href="/rent-schedules"
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                  >
                    <span>{tNav('rentSchedules')}</span>
                    <ArrowCorner className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-4 flex flex-wrap items-baseline gap-3">
                  <span
                    className={
                      totalOutstanding > 0
                        ? 'font-display text-3xl font-bold text-red-600 dark:text-red-400 tabular-nums sm:text-4xl'
                        : 'font-display text-3xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums sm:text-4xl'
                    }
                  >
                    {formatEgp(totalOutstanding, locale)}
                  </span>
                  {totalOutstanding > 0 ? (
                    <Badge variant="destructive">
                      <AlertCircle className="h-3 w-3" />
                      <span>{tNav('rentSchedules')}</span>
                    </Badge>
                  ) : (
                    <Badge variant="positive">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>0%</span>
                    </Badge>
                  )}
                </div>

                <p className="mt-4 max-w-xl text-xs leading-relaxed text-muted-foreground">
                  {t('financialEngineNoticeBody')}
                </p>
              </div>

              <div className="flex flex-col justify-between bg-muted/35 p-6 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">
                    {tProp('unitsSummary')}
                  </span>
                  <span className="font-display text-xl font-bold text-foreground tabular-nums">
                    {occupancyRate}%
                  </span>
                </div>

                <div className="my-4 space-y-2">
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-brand transition-all duration-300"
                      style={{ width: `${occupancyRate}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-brand" />
                      {t('occupiedUnits')}: {occupiedUnits}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                      {t('vacantUnits')}: {vacantUnits}
                    </span>
                  </div>
                </div>

                <Separator className="my-2" />

                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    {t('totalUnits')}
                  </span>
                  <Link
                    href="/units"
                    className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-brand tabular-nums"
                  >
                    <span>{totalUnits}</span>
                    <ArrowCorner className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </Card>

          {/* Secondary Metric Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/properties" className="group block">
              <Card className="transition-colors group-hover:border-brand/50">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    {t('totalProperties')}
                  </CardTitle>
                  <Building2 className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-brand" />
                </CardHeader>
                <CardContent>
                  <div className="font-display text-2xl font-bold tabular-nums">
                    {totalProperties}
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link href="/leases" className="group block">
              <Card className="transition-colors group-hover:border-brand/50">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    {tNav('leases')}
                  </CardTitle>
                  <FileSignature className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </CardHeader>
                <CardContent>
                  <div className="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {activeLeasesCount}
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link href="/units" className="group block">
              <Card className="transition-colors group-hover:border-brand/50">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    {t('vacantUnits')}
                  </CardTitle>
                  <DoorOpen className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                </CardHeader>
                <CardContent>
                  <div className="font-display text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                    {vacantUnits}
                  </div>
                </CardContent>
              </Card>
            </Link>

            <Link href="/tenants" className="group block">
              <Card className="transition-colors group-hover:border-brand/50">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-xs font-medium text-muted-foreground">
                    {t('totalTenants')}
                  </CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-brand" />
                </CardHeader>
                <CardContent>
                  <div className="font-display text-2xl font-bold tabular-nums">
                    {totalTenants}
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>

          {/* Active Properties Breakdown */}
          {activeProperties.length > 0 ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="font-display text-base font-semibold">
                  {tProp('title')}
                </CardTitle>
                <Link
                  href="/properties"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                >
                  <span>{tNav('properties')}</span>
                  <ArrowCorner className="h-3.5 w-3.5" />
                </Link>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0">
                {activeProperties.map((prop) => {
                  const pct =
                    prop.totalUnitsCount > 0
                      ? Math.round(
                          (prop.occupiedUnitsCount / prop.totalUnitsCount) *
                            100,
                        )
                      : 0;
                  return (
                    <Link
                      key={prop.id}
                      href={`/properties/${prop.id}`}
                      className="flex flex-col gap-3 px-6 py-4 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="truncate font-semibold text-foreground">
                          {prop.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {tProp(`types.${prop.propertyType}`)} — {prop.city}
                          {prop.district ? `, ${prop.district}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 sm:w-64">
                        <div className="flex-1 space-y-1">
                          <div className="flex justify-between text-xs tabular-nums">
                            <span className="text-muted-foreground">
                              {tProp('occupiedOfTotal', {
                                occupied: prop.occupiedUnitsCount,
                                total: prop.totalUnitsCount,
                              })}
                            </span>
                            <span className="font-medium">{pct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-brand"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <ArrowCorner className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </div>
                    </Link>
                  );
                })}
              </CardContent>
            </Card>
          ) : null}
        </>
      )}

      <PropertyFormDialog
        open={propertyDialogOpen}
        onOpenChange={setPropertyDialogOpen}
      />
      <UnitFormDialog
        open={unitDialogOpen}
        onOpenChange={setUnitDialogOpen}
        properties={activeProperties}
      />
      <TenantFormDialog
        open={tenantDialogOpen}
        onOpenChange={setTenantDialogOpen}
      />
    </div>
  );
}
