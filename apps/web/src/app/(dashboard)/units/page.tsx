'use client';

import * as React from 'react';
import type {
  SupportedLocale,
  UnitDto,
  UnitOccupancyStatus,
} from '@pms/shared';
import {
  CheckCircle2,
  DoorOpen,
  Eye,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { useProperties } from '@/features/properties/hooks';
import { useUnits } from '@/features/units/hooks';
import { UnitFormDialog } from '@/features/units/unit-form-dialog';

export default function UnitsPage() {
  const tUnits = useTranslations('units');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  const [search, setSearch] = React.useState('');
  const [propertyIdFilter, setPropertyIdFilter] = React.useState('');
  const [occupancyFilter, setOccupancyFilter] = React.useState<
    UnitOccupancyStatus | ''
  >('');
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingUnit, setEditingUnit] = React.useState<UnitDto | null>(null);

  const propertiesQuery = useProperties({ status: 'ACTIVE', limit: 100 });
  const unitsQuery = useUnits({
    propertyId: propertyIdFilter || undefined,
    occupancyStatus: occupancyFilter || undefined,
    search: search.trim() || undefined,
    limit: 100,
  });

  const activeProperties = propertiesQuery.data?.data ?? [];
  const units = unitsQuery.data?.data ?? [];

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

        <Select
          dir={dir}
          value={propertyIdFilter || '__all__'}
          onValueChange={(v) => setPropertyIdFilter(v === '__all__' ? '' : v)}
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
          dir={dir}
          value={occupancyFilter || '__all__'}
          onValueChange={(v) =>
            setOccupancyFilter(
              v === '__all__' ? '' : (v as UnitOccupancyStatus),
            )
          }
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
      ) : units.length === 0 ? (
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
            <TableBody>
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
                    <Badge variant="neutral">
                      {tUnits(`adminStatuses.${unit.administrativeStatus}`)}
                    </Badge>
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
                          setDialogOpen(true);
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
        </Card>
      )}

      <UnitFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        properties={activeProperties}
        unit={editingUnit}
      />
    </div>
  );
}
