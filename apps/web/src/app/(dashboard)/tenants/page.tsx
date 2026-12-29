'use client';

import * as React from 'react';
import type { SupportedLocale, TenantDto } from '@eirady/shared';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Pencil,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DataTablePagination } from '@/components/ui/data-table-pagination';
import { Input } from '@/components/ui/input';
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
import { useTenants } from '@/features/tenants/hooks';
import { TenantFormDialog } from '@/features/tenants/tenant-form-dialog';
import { usePagination } from '@/hooks/use-pagination';
import { formatEgp } from '@/lib/utils';

export default function TenantsPage() {
  const tTenants = useTranslations('tenants');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const { page, limit, setPage, setLimit, resetPage } = usePagination();
  const [search, setSearch] = React.useState('');
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingTenant, setEditingTenant] = React.useState<TenantDto | null>(
    null,
  );

  const tenantsQuery = useTenants({
    search: search.trim() || undefined,
    page,
    limit,
  });

  const tenants = tenantsQuery.data?.data ?? [];
  const meta = tenantsQuery.data?.meta;

  const handleOpenCreate = () => {
    setEditingTenant(null);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {tTenants('title')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {tTenants('subtitle')}
          </p>
        </div>

        <Button onClick={handleOpenCreate}>
          <Plus className="h-4 w-4" />
          <span>{tTenants('addTenant')}</span>
        </Button>
      </div>

      <div className="relative max-w-md">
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

      {tenantsQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : tenantsQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
            <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void tenantsQuery.refetch()}
            >
              {tCommon('retry')}
            </Button>
          </CardContent>
        </Card>
      ) : tenants.length === 0 && (meta?.total ?? 0) === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Users className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">
              {tTenants('emptyTitle')}
            </h3>
            <p className="max-w-md text-sm text-muted-foreground">
              {tTenants('emptyDescription')}
            </p>
            <Button size="sm" onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" />
              <span>{tTenants('addTenant')}</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tTenants('fullName')}</TableHead>
                <TableHead>{tTenants('phone')}</TableHead>
                <TableHead>{tTenants('email')}</TableHead>
                <TableHead>{tTenants('activeLeases')}</TableHead>
                <TableHead>{tTenants('outstandingBalance')}</TableHead>
                <TableHead className="text-end">{tCommon('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody
              className={
                tenantsQuery.isPlaceholderData
                  ? 'opacity-60 transition-opacity'
                  : undefined
              }
            >
              {tenants.map((tenant) => {
                const hasArrears = Number(tenant.outstandingBalance) > 0;
                return (
                  <TableRow key={tenant.id}>
                    <TableCell className="font-semibold">
                      <Link
                        href={`/tenants/${tenant.id}`}
                        className="hover:text-brand hover:underline"
                      >
                        {tenant.fullName}
                      </Link>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      <span dir="ltr" className="inline-block">
                        {tenant.phone}
                      </span>
                    </TableCell>
                    <TableCell>
                      {tenant.email ? (
                        <span dir="ltr" className="inline-block">
                          {tenant.email}
                        </span>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {tenant.activeLeasesCount}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {hasArrears ? (
                        <Badge variant="destructive">
                          <AlertCircle className="h-3 w-3" />
                          <span>
                            {formatEgp(tenant.outstandingBalance, locale)}
                          </span>
                        </Badge>
                      ) : (
                        <Badge variant="positive">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>
                            {formatEgp(tenant.outstandingBalance, locale)}
                          </span>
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
                                  <Link href={`/tenants/${tenant.id}`} />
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
                                onClick={() => {
                                  setEditingTenant(tenant);
                                  setDialogOpen(true);
                                }}
                              />
                            }
                          >
                            <Pencil className="h-4 w-4" />
                          </TooltipTrigger>
                          <TooltipContent>{tCommon('edit')}</TooltipContent>
                        </Tooltip>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <DataTablePagination
            meta={meta}
            page={page}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={setLimit}
            isFetching={tenantsQuery.isFetching}
          />
        </Card>
      )}

      <TenantFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        tenant={editingTenant}
      />
    </div>
  );
}
