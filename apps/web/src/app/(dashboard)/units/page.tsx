'use client';

import * as React from 'react';
import type {
  SupportedLocale,
  UnitDto,
  UnitOccupancyStatus,
} from '@eirady/shared';
import {
  CheckCircle2,
  Copy,
  DoorOpen,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { PortfolioLimitBanner } from '@/components/billing/portfolio-limit-banner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmActionDialog } from '@/components/ui/confirm-action-dialog';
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
import { useProperties } from '@/features/properties/hooks';
import { useDeleteUnit, useUnits } from '@/features/units/hooks';
import { DuplicateUnitDialog } from '@/features/units/duplicate-unit-dialog';
import { FloorBadge } from '@/features/units/floor-display';
import { UnitFormDialog } from '@/features/units/unit-form-dialog';
import { usePagination } from '@/hooks/use-pagination';
import { localizeApiError } from '@/lib/api/error-messages';

export default function UnitsPage() {
  const tUnits = useTranslations('units');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const { page, limit, setPage, setLimit, resetPage } = usePagination();
  const [search, setSearch] = React.useState('');
  const [propertyIdFilter, setPropertyIdFilter] = React.useState('');
  const [occupancyFilter, setOccupancyFilter] = React.useState<
    UnitOccupancyStatus | ''
  >('');
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingUnit, setEditingUnit] = React.useState<UnitDto | null>(null);
  const [duplicatingUnit, setDuplicatingUnit] = React.useState<UnitDto | null>(
    null,
  );
  const [duplicateOpen, setDuplicateOpen] = React.useState(false);
  const [deletingUnit, setDeletingUnit] = React.useState<UnitDto | null>(null);

  const deleteUnitMutation = useDeleteUnit();

  const propertiesQuery = useProperties({ status: 'ACTIVE', limit: 100 });
  const unitsQuery = useUnits({
    propertyId: propertyIdFilter || undefined,
    occupancyStatus: occupancyFilter || undefined,
    search: search.trim() || undefined,
    page,
    limit,
  });

  const activeProperties = propertiesQuery.data?.data ?? [];
  const units = unitsQuery.data?.data ?? [];
  const meta = unitsQuery.data?.meta;

  const handleOpenCreate = () => {
    setEditingUnit(null);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {tUnits('title')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {tUnits('subtitle')}
          </p>
        </div>

        <Button
          disabled={activeProperties.length === 0}
          onClick={handleOpenCreate}
        >
          <Plus className="h-4 w-4" />
          <span>{tUnits('addUnit')}</span>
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
            __all__: `${tUnits('property')}: ${tCommon('all')}`,
            ...Object.fromEntries(activeProperties.map((p) => [p.id, p.name])),
          }}
          value={propertyIdFilter || '__all__'}
          onValueChange={(v) => {
            setPropertyIdFilter(!v || v === '__all__' ? '' : v);
            resetPage();
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">
              {tUnits('property')}: {tCommon('all')}
            </SelectItem>
            {activeProperties.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={{
            __all__: `${tUnits('occupancy')}: ${tCommon('all')}`,
            OCCUPIED: tUnits('occupancyStatuses.OCCUPIED'),
            VACANT: tUnits('occupancyStatuses.VACANT'),
          }}
          value={occupancyFilter || '__all__'}
          onValueChange={(v) => {
            setOccupancyFilter(
              !v || v === '__all__' ? '' : (v as UnitOccupancyStatus),
            );
            resetPage();
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">
              {tUnits('occupancy')}: {tCommon('all')}
            </SelectItem>
            <SelectItem value="OCCUPIED">
              {tUnits('occupancyStatuses.OCCUPIED')}
            </SelectItem>
            <SelectItem value="VACANT">
              {tUnits('occupancyStatuses.VACANT')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {unitsQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : unitsQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
            <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void unitsQuery.refetch()}
            >
              {tCommon('retry')}
            </Button>
          </CardContent>
        </Card>
      ) : units.length === 0 && (meta?.total ?? 0) === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <DoorOpen className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">{tUnits('emptyTitle')}</h3>
            <p className="max-w-md text-sm text-muted-foreground">
              {tUnits('emptyDescription')}
            </p>
            {activeProperties.length > 0 ? (
              <Button size="sm" onClick={handleOpenCreate}>
                <Plus className="h-4 w-4" />
                <span>{tUnits('addUnit')}</span>
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tUnits('unitNumber')}</TableHead>
                <TableHead>{tUnits('property')}</TableHead>
                <TableHead>{tUnits('unitType')}</TableHead>
                <TableHead>{tUnits('floor')}</TableHead>
                <TableHead>{tUnits('occupancy')}</TableHead>
                <TableHead>{tUnits('adminStatus')}</TableHead>
                <TableHead className="text-end">{tCommon('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody
              className={
                unitsQuery.isPlaceholderData
                  ? 'opacity-60 transition-opacity'
                  : undefined
              }
            >
              {units.map((unit) => (
                <TableRow key={unit.id}>
                  <TableCell className="font-semibold">
                    <Link
                      href={`/units/${unit.id}`}
                      className="hover:text-brand hover:underline"
                    >
                      {unit.unitNumber}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/properties/${unit.propertyId}`}
                      className="text-muted-foreground hover:text-foreground hover:underline"
                    >
                      {unit.propertyName ?? '—'}
                    </Link>
                  </TableCell>
                  <TableCell>{tUnits(`types.${unit.unitType}`)}</TableCell>
                  <TableCell>
                    <FloorBadge floor={unit.floor} />
                  </TableCell>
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
                    <Badge variant="neutral">
                      {tUnits(`adminStatuses.${unit.administrativeStatus}`)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-end">
                    <div className="flex items-center justify-end gap-1">
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              render={<Link href={`/units/${unit.id}`} />}
                              nativeButton={false}
                              variant="ghost"
                              size="sm"
                              aria-label={tCommon('view')}
                            />
                          }
                        >
                          <Eye className="h-4 w-4" />
                        </TooltipTrigger>
                        <TooltipContent>{tCommon('view')}</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={tUnits('duplicate.action')}
                              onClick={() => {
                                setDuplicatingUnit(unit);
                                setDuplicateOpen(true);
                              }}
                            />
                          }
                        >
                          <Copy className="h-4 w-4" />
                        </TooltipTrigger>
                        <TooltipContent>
                          {tUnits('duplicate.action')}
                        </TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={tCommon('edit')}
                              onClick={() => {
                                setEditingUnit(unit);
                                setDialogOpen(true);
                              }}
                            />
                          }
                        >
                          <Pencil className="h-4 w-4" />
                        </TooltipTrigger>
                        <TooltipContent>{tCommon('edit')}</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          render={<span className="inline-flex" />}
                        >
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={unit.occupancyStatus === 'OCCUPIED'}
                            aria-label={tUnits('delete.action')}
                            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none"
                            onClick={() => setDeletingUnit(unit)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          {unit.occupancyStatus === 'OCCUPIED'
                            ? tUnits('delete.occupiedDisabledHint')
                            : tUnits('delete.action')}
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <DataTablePagination
            meta={meta}
            page={page}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={setLimit}
            isFetching={unitsQuery.isFetching}
          />
        </Card>
      )}

      <UnitFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        properties={activeProperties}
        unit={editingUnit}
      />

      <DuplicateUnitDialog
        open={duplicateOpen}
        onOpenChange={setDuplicateOpen}
        sourceUnit={duplicatingUnit}
        properties={activeProperties}
        existingUnitNumbers={
          duplicatingUnit
            ? units
                .filter((u) => u.propertyId === duplicatingUnit.propertyId)
                .map((u) => u.unitNumber)
            : undefined
        }
      />

      <ConfirmActionDialog
        open={Boolean(deletingUnit)}
        onOpenChange={(open) => {
          if (!open) setDeletingUnit(null);
        }}
        title={tUnits('delete.title', {
          unitNumber: deletingUnit?.unitNumber ?? '',
        })}
        description={tUnits('delete.description')}
        confirmLabel={tUnits('delete.confirmCta')}
        destructive
        loading={deleteUnitMutation.isPending}
        onConfirm={async () => {
          if (!deletingUnit) return;
          try {
            await deleteUnitMutation.mutateAsync(deletingUnit.id);
            toast.success(
              tUnits('delete.successToast', {
                unitNumber: deletingUnit.unitNumber,
              }),
            );
            setDeletingUnit(null);
          } catch (error) {
            toast.error(localizeApiError(error, locale));
          }
        }}
      />
    </div>
  );
}
