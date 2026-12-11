'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  DoorClosed,
  DoorOpen,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useProperties } from '@/features/properties/hooks';
import { PropertyFormDialog } from '@/features/properties/property-form-dialog';
import { useTenants } from '@/features/tenants/hooks';
import { TenantFormDialog } from '@/features/tenants/tenant-form-dialog';
import { useUnits } from '@/features/units/hooks';
import { UnitFormDialog } from '@/features/units/unit-form-dialog';
import { formatEgp } from '@/lib/utils';

export default function DashboardOverviewPage() {
  const t = useTranslations('dashboard');
  const locale = useLocale() as SupportedLocale;

  const propertiesQuery = useProperties({ status: 'ACTIVE', limit: 100 });
  const unitsQuery = useUnits({ limit: 100 });
  const tenantsQuery = useTenants({ limit: 100 });

  const [propertyDialogOpen, setPropertyDialogOpen] = React.useState(false);
  const [unitDialogOpen, setUnitDialogOpen] = React.useState(false);
  const [tenantDialogOpen, setTenantDialogOpen] = React.useState(false);

  const isLoading =
    propertiesQuery.isLoading ||
    unitsQuery.isLoading ||
    tenantsQuery.isLoading;

  const activeProperties = propertiesQuery.data?.data ?? [];
  const totalProperties = propertiesQuery.data?.meta.total ?? 0;

  let totalUnits = 0;
  let occupiedUnits = 0;
  let vacantUnits = 0;
  for (const prop of activeProperties) {
    totalUnits += prop.totalUnitsCount;
    occupiedUnits += prop.occupiedUnitsCount;
    vacantUnits += prop.vacantUnitsCount;
  }

  const totalTenants = tenantsQuery.data?.meta.total ?? 0;
  const totalOutstanding = (tenantsQuery.data?.data ?? []).reduce(
    (acc, tenant) => acc + Number(tenant.outstandingBalance || 0),
    0,
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/properties" className="block">
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t('totalProperties')}
                </CardTitle>
                <Building2 className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums">
                  {totalProperties}
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/units" className="block">
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t('totalUnits')}
                </CardTitle>
                <DoorClosed className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums">
                  {totalUnits}
                </div>
              </CardContent>
            </Card>
          </Link>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t('occupiedUnits')}
              </CardTitle>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-700 tabular-nums">
                {occupiedUnits}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t('vacantUnits')}
              </CardTitle>
              <DoorOpen className="h-4 w-4 text-amber-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-700 tabular-nums">
                {vacantUnits}
              </div>
            </CardContent>
          </Card>

          <Link href="/tenants" className="block">
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {t('totalTenants')}
                </CardTitle>
                <Users className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums">
                  {totalTenants}
                </div>
              </CardContent>
            </Card>
          </Link>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {t('outstandingRent')}
              </CardTitle>
              <AlertCircle
                className={
                  totalOutstanding > 0
                    ? 'h-4 w-4 text-red-600'
                    : 'h-4 w-4 text-emerald-600'
                }
              />
            </CardHeader>
            <CardContent>
              <div
                className={
                  totalOutstanding > 0
                    ? 'text-2xl font-bold text-red-700 tabular-nums'
                    : 'text-2xl font-bold text-slate-900 tabular-nums'
                }
              >
                {formatEgp(totalOutstanding, locale)}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="border-emerald-200/70 bg-emerald-50/40">
        <CardContent className="flex items-start gap-3 p-5">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">
              {t('financialEngineNoticeTitle')}
            </p>
            <p className="text-sm text-slate-600">
              {t('financialEngineNoticeBody')}
            </p>
          </div>
        </CardContent>
      </Card>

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
