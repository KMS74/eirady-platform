'use client';

import * as React from 'react';
import type { PropertyDto, SupportedLocale } from '@eirady/shared';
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
import {
  useArchiveProperty,
  useProperties,
  useRestoreProperty,
} from '@/features/properties/hooks';
import { PropertyFormDialog } from '@/features/properties/property-form-dialog';
import { usePagination } from '@/hooks/use-pagination';
import { localizeApiError } from '@/lib/api/error-messages';

export default function PropertiesPage() {
  const tProp = useTranslations('properties');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const { page, limit, setPage, setLimit, resetPage } = usePagination();
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<
    'ACTIVE' | 'ARCHIVED' | 'ALL'
  >('ACTIVE');
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingProperty, setEditingProperty] =
    React.useState<PropertyDto | null>(null);
  const [archivingProperty, setArchivingProperty] =
    React.useState<PropertyDto | null>(null);

  const propertiesQuery = useProperties({
    status: statusFilter,
    search: search.trim() || undefined,
    page,
    limit,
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

  const handleConfirmArchive = async () => {
    if (!archivingProperty) {
      return;
    }
    try {
      await archiveMutation.mutateAsync(archivingProperty.id);
      setArchivingProperty(null);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const handleRestore = async (property: PropertyDto) => {
    try {
      await restoreMutation.mutateAsync(property.id);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  const properties = propertiesQuery.data?.data ?? [];
  const meta = propertiesQuery.data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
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

      <PortfolioLimitBanner />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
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
        <div className="w-full sm:w-52">
          <Select
            items={{
              ACTIVE: tProp('statuses.ACTIVE'),
              ARCHIVED: tProp('statuses.ARCHIVED'),
              ALL: tCommon('all'),
            }}
            value={statusFilter}
            onValueChange={(val) => {
              if (!val) return;
              setStatusFilter(val as 'ACTIVE' | 'ARCHIVED' | 'ALL');
              resetPage();
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIVE">{tProp('statuses.ACTIVE')}</SelectItem>
              <SelectItem value="ARCHIVED">
                {tProp('statuses.ARCHIVED')}
              </SelectItem>
              <SelectItem value="ALL">{tCommon('all')}</SelectItem>
            </SelectContent>
          </Select>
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
      ) : properties.length === 0 && (meta?.total ?? 0) === 0 ? (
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
        <Card className="overflow-hidden">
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
            <TableBody
              className={
                propertiesQuery.isPlaceholderData
                  ? 'opacity-60 transition-opacity'
                  : undefined
              }
            >
              {properties.map((property) => (
                <TableRow key={property.id}>
                  <TableCell className="font-semibold">
                    <Link
                      href={`/properties/${property.id}`}
                      className="hover:text-brand hover:underline"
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
                    {property.district ? ` (${property.district})` : ''}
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
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              render={
                                <Link href={`/properties/${property.id}`} />
                              }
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
                              aria-label={tCommon('edit')}
                              onClick={() => handleOpenEdit(property)}
                            />
                          }
                        >
                          <Pencil className="h-4 w-4" />
                        </TooltipTrigger>
                        <TooltipContent>{tCommon('edit')}</TooltipContent>
                      </Tooltip>
                      {property.status === 'ACTIVE' ? (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={tCommon('archive')}
                                onClick={() => setArchivingProperty(property)}
                              />
                            }
                          >
                            <Archive className="h-4 w-4 text-muted-foreground" />
                          </TooltipTrigger>
                          <TooltipContent>{tCommon('archive')}</TooltipContent>
                        </Tooltip>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={tCommon('restore')}
                                onClick={() => void handleRestore(property)}
                              />
                            }
                          >
                            <RotateCcw className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          </TooltipTrigger>
                          <TooltipContent>{tCommon('restore')}</TooltipContent>
                        </Tooltip>
                      )}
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
            isFetching={propertiesQuery.isFetching}
          />
        </Card>
      )}

      <PropertyFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        property={editingProperty}
      />

      <ConfirmActionDialog
        open={Boolean(archivingProperty)}
        onOpenChange={(open) => {
          if (!open) setArchivingProperty(null);
        }}
        title={`${tCommon('archive')} — ${archivingProperty?.name ?? ''}`}
        description={tProp('archiveConfirm')}
        confirmLabel={tCommon('archive')}
        destructive
        loading={archiveMutation.isPending}
        onConfirm={handleConfirmArchive}
      />
    </div>
  );
}
