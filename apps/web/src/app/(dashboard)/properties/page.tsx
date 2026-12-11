'use client';

import * as React from 'react';
import type { PropertyDto } from '@pms/shared';
import {
  Archive,
  Building2,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { toast } from 'sonner';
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
import {
  useArchiveProperty,
  useProperties,
  useRestoreProperty,
} from '@/features/properties/hooks';
import { PropertyFormDialog } from '@/features/properties/property-form-dialog';

export default function PropertiesPage() {
  const tProp = useTranslations('properties');
  const tCommon = useTranslations('common');

  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<
    'ACTIVE' | 'ARCHIVED' | 'ALL'
  >('ACTIVE');
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingProperty, setEditingProperty] =
    React.useState<PropertyDto | null>(null);

  const propertiesQuery = useProperties({
    status: statusFilter,
    search: search.trim() || undefined,
    limit: 50,
  });
  const archiveMutation = useArchiveProperty();
  const restoreMutation = useRestoreProperty();

  const handleOpenCreate = () => {
    setEditingProperty(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (property: PropertyDto) => {
    setEditingProperty(property);
    setDialogOpen(true);
  };

  const handleArchive = async (property: PropertyDto) => {
    if (!window.confirm(tProp('archiveConfirm'))) {
      return;
    }
    try {
      await archiveMutation.mutateAsync(property.id);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to archive property',
      );
    }
  };

  const handleRestore = async (property: PropertyDto) => {
    try {
      await restoreMutation.mutateAsync(property.id);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to restore property',
      );
    }
  };

  const properties = propertiesQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {tProp('title')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {tProp('subtitle')}
          </p>
        </div>

        <Button onClick={handleOpenCreate}>
          <Plus className="h-4 w-4" />
          <span>{tProp('addProperty')}</span>
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tCommon('search')}
            className="ps-9"
          />
        </div>
        <div className="w-full sm:w-48">
          <NativeSelect
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ACTIVE' | 'ARCHIVED' | 'ALL')
            }
          >
            <option value="ACTIVE">{tProp('statuses.ACTIVE')}</option>
            <option value="ARCHIVED">{tProp('statuses.ARCHIVED')}</option>
            <option value="ALL">{tCommon('all')}</option>
          </NativeSelect>
        </div>
      </div>

      {propertiesQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : propertiesQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
            <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void propertiesQuery.refetch()}
            >
              {tCommon('retry')}
            </Button>
          </CardContent>
        </Card>
      ) : properties.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Building2 className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">{tProp('emptyTitle')}</h3>
            <p className="max-w-md text-sm text-muted-foreground">
              {tProp('emptyDescription')}
            </p>
            <Button size="sm" onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" />
              <span>{tProp('addProperty')}</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tProp('name')}</TableHead>
                <TableHead>{tProp('type')}</TableHead>
                <TableHead>{tProp('city')}</TableHead>
                <TableHead>{tProp('unitsSummary')}</TableHead>
                <TableHead>{tProp('status')}</TableHead>
                <TableHead className="text-end">{tCommon('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {properties.map((property) => (
                <TableRow key={property.id}>
                  <TableCell className="font-semibold">
                    <Link
                      href={`/properties/${property.id}`}
                      className="hover:text-primary hover:underline"
                    >
                      {property.name}
                    </Link>
                    <p className="text-xs font-normal text-muted-foreground">
                      {property.address}
                    </p>
                  </TableCell>
                  <TableCell>
                    {tProp(`types.${property.propertyType}`)}
                  </TableCell>
                  <TableCell>
                    {property.city}
                    {property.district ? ` • ${property.district}` : ''}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {tProp('occupiedOfTotal', {
                      occupied: property.occupiedUnitsCount,
                      total: property.totalUnitsCount,
                    })}
                  </TableCell>
                  <TableCell>
                    {property.status === 'ACTIVE' ? (
                      <Badge variant="positive">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{tProp('statuses.ACTIVE')}</span>
                      </Badge>
                    ) : (
                      <Badge variant="neutral">
                        <Archive className="h-3 w-3" />
                        <span>{tProp('statuses.ARCHIVED')}</span>
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-end">
                    <div className="flex items-center justify-end gap-1">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/properties/${property.id}`}>
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEdit(property)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {property.status === 'ACTIVE' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleArchive(property)}
                          title={tCommon('archive')}
                        >
                          <Archive className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleRestore(property)}
                          title={tCommon('restore')}
                        >
                          <RotateCcw className="h-4 w-4 text-emerald-600" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <PropertyFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        property={editingProperty}
      />
    </div>
  );
}
