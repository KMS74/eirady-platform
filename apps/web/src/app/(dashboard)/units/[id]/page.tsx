'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  DoorOpen,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { LeaseStatusBadge } from '@/components/leases/status-badges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmActionDialog } from '@/components/ui/confirm-action-dialog';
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
import { useProperties } from '@/features/properties/hooks';
import { EntityMaintenanceCard } from '@/features/maintenance/entity-maintenance-card';
import { useDeleteUnit, useUnitDetail } from '@/features/units/hooks';
import { DuplicateUnitDialog } from '@/features/units/duplicate-unit-dialog';
import { UnitFormDialog } from '@/features/units/unit-form-dialog';
import { localizeApiError } from '@/lib/api/error-messages';
import { formatCairoDate, formatEgp, formatFloorLabel } from '@/lib/utils';

export default function UnitDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const unitId = params.id;
  const locale = useLocale() as SupportedLocale;
  const tUnits = useTranslations('units');
  const tLeases = useTranslations('leases');
  const tProp = useTranslations('properties');
  const tCommon = useTranslations('common');

  const { data: unit, isLoading, isError, refetch } = useUnitDetail(unitId);
  const propertiesQuery = useProperties({ status: 'ALL', limit: 100 });
  const [editOpen, setEditOpen] = React.useState(false);
  const [duplicateOpen, setDuplicateOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

  const deleteUnitMutation = useDeleteUnit();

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
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight">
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
            {unit.floor
              ? ` • ${tUnits('floor')}: ${formatFloorLabel(unit.floor, locale)}`
              : ''}
            {unit.areaSqm ? ` • ${unit.areaSqm} m²` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDuplicateOpen(true)}
          >
            <Copy className="h-4 w-4" />
            <span>{tUnits('duplicate.action')}</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="h-4 w-4" />
            <span>{tCommon('edit')}</span>
          </Button>
          <Tooltip>
            <TooltipTrigger render={<span className="inline-flex" />}>
              <Button
                variant="outline"
                size="sm"
                disabled={unit.leases.length > 0}
                className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                <span>{tUnits('delete.action')}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {unit.leases.length > 0
                ? tUnits('delete.hasLeasesDisabledHint')
                : tUnits('delete.action')}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      <Card className="overflow-hidden">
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
                  <TableHead>{tLeases('startDate')}</TableHead>
                  <TableHead>{tLeases('endDate')}</TableHead>
                  <TableHead>{tLeases('monthlyRent')}</TableHead>
                  <TableHead>{tProp('status')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {unit.leases.map((lease) => (
                  <TableRow key={lease.id}>
                    <TableCell className="font-semibold">
                      <Link
                        href={`/leases/${lease.id}`}
                        className="hover:text-brand hover:underline"
                      >
                        {lease.tenantName}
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

      <EntityMaintenanceCard propertyId={unit.propertyId} unitId={unit.id} />

      <UnitFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        properties={propertiesQuery.data?.data ?? []}
        unit={unit}
      />

      <DuplicateUnitDialog
        open={duplicateOpen}
        onOpenChange={setDuplicateOpen}
        sourceUnit={unit}
        properties={propertiesQuery.data?.data ?? []}
      />

      <ConfirmActionDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={tUnits('delete.title', { unitNumber: unit.unitNumber })}
        description={tUnits('delete.description')}
        confirmLabel={tUnits('delete.confirmCta')}
        destructive
        loading={deleteUnitMutation.isPending}
        onConfirm={async () => {
          try {
            await deleteUnitMutation.mutateAsync(unit.id);
            toast.success(
              tUnits('delete.successToast', { unitNumber: unit.unitNumber }),
            );
            setDeleteOpen(false);
            router.push('/units');
          } catch (error) {
            toast.error(localizeApiError(error, locale));
          }
        }}
      />
    </div>
  );
}
