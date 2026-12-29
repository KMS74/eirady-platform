'use client';

import * as React from 'react';
import {
  ExpenseCategory,
  type ExpenseDto,
  type SupportedLocale,
  type TransactionStatus,
} from '@eirady/shared';
import {
  CheckCircle2,
  Paperclip,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { AttachmentPreviewDialog } from '@/components/ui/attachment-preview-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { useExpenses, useReverseExpense } from '@/features/expenses/hooks';
import { RecordExpenseDialog } from '@/features/expenses/record-expense-dialog';
import { useProperties } from '@/features/properties/hooks';
import { usePagination } from '@/hooks/use-pagination';
import { localizeApiError } from '@/lib/api/error-messages';
import { formatCairoDate, formatEgp } from '@/lib/utils';

const CATEGORIES = [
  ExpenseCategory.MAINTENANCE,
  ExpenseCategory.REPAIRS,
  ExpenseCategory.UTILITIES,
  ExpenseCategory.CLEANING,
  ExpenseCategory.PROPERTY_FEES,
  ExpenseCategory.TAXES_AND_GOV_FEES,
  ExpenseCategory.OTHER,
] as const;

export default function ExpensesPage() {
  const tExp = useTranslations('expenses');
  const tLeases = useTranslations('leases');
  const tCommon = useTranslations('common');
  const locale = useLocale() as SupportedLocale;

  const { page, limit, setPage, setLimit, resetPage } = usePagination();
  const [search, setSearch] = React.useState('');
  const [propertyId, setPropertyId] = React.useState('');
  const [category, setCategory] = React.useState<ExpenseCategory | ''>('');
  const [statusFilter, setStatusFilter] = React.useState<
    TransactionStatus | ''
  >('');
  const [recordOpen, setRecordOpen] = React.useState(false);
  const [reversingExpense, setReversingExpense] =
    React.useState<ExpenseDto | null>(null);
  const [previewAttachmentId, setPreviewAttachmentId] = React.useState<
    string | null
  >(null);
  const previewAttachment = React.useMemo(
    () => (previewAttachmentId ? { id: previewAttachmentId } : null),
    [previewAttachmentId],
  );

  const propertiesQuery = useProperties({ status: 'ALL', limit: 100 });
  const expensesQuery = useExpenses({
    propertyId: propertyId || undefined,
    category: category || undefined,
    status: statusFilter || undefined,
    search: search.trim() || undefined,
    page,
    limit,
  });
  const reverseMutation = useReverseExpense();

  const properties = propertiesQuery.data?.data ?? [];
  const expenses = expensesQuery.data?.data ?? [];
  const meta = expensesQuery.data?.meta;

  const summary = {
    total: Number(expensesQuery.data?.summary?.totalAmount ?? 0),
    count: expensesQuery.data?.summary?.postedCount ?? 0,
  };

  const handleConfirmReverse = async (reason: string) => {
    if (!reversingExpense) return;
    try {
      await reverseMutation.mutateAsync({
        expenseId: reversingExpense.id,
        reason,
      });
      setReversingExpense(null);
    } catch (error) {
      toast.error(localizeApiError(error, locale));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {tExp('title')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {tExp('subtitle')}
          </p>
        </div>

        <Button onClick={() => setRecordOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>{tExp('recordExpense')}</span>
        </Button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative">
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
            __all__: `${tExp('property')}: ${tCommon('all')}`,
            ...Object.fromEntries(properties.map((p) => [p.id, p.name])),
          }}
          value={propertyId || '__all__'}
          onValueChange={(v) => {
            setPropertyId(!v || v === '__all__' ? '' : v);
            resetPage();
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">
              {tExp('property')}: {tCommon('all')}
            </SelectItem>
            {properties.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={{
            __all__: `${tExp('category')}: ${tCommon('all')}`,
            ...Object.fromEntries(
              CATEGORIES.map((cat) => [cat, tExp(`categories.${cat}`)]),
            ),
          }}
          value={category || '__all__'}
          onValueChange={(v) => {
            setCategory(
              !v || v === '__all__' ? '' : (v as ExpenseCategory),
            );
            resetPage();
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">
              {tExp('category')}: {tCommon('all')}
            </SelectItem>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {tExp(`categories.${cat}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={{
            __all__: tCommon('all'),
            POSTED: tExp('statuses.POSTED'),
            REVERSED: tExp('statuses.REVERSED'),
          }}
          value={statusFilter || '__all__'}
          onValueChange={(v) => {
            setStatusFilter(
              !v || v === '__all__' ? '' : (v as TransactionStatus),
            );
            resetPage();
          }}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">{tCommon('all')}</SelectItem>
            <SelectItem value="POSTED">{tExp('statuses.POSTED')}</SelectItem>
            <SelectItem value="REVERSED">
              {tExp('statuses.REVERSED')}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Live Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {tExp('filteredTotal')}
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {formatEgp(summary.total, locale)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              {tExp('filteredCount')}
            </CardTitle>
          </CardHeader>
          <CardContent className="font-display text-xl font-bold tabular-nums">
            {summary.count}
          </CardContent>
        </Card>
      </div>

      {/* Expenses Table */}
      {expensesQuery.isLoading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : expensesQuery.isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-12">
            <p className="text-sm text-destructive">{tCommon('errorLoading')}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void expensesQuery.refetch()}
            >
              {tCommon('retry')}
            </Button>
          </CardContent>
        </Card>
      ) : expenses.length === 0 && (meta?.total ?? 0) === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <Receipt className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold">{tExp('emptyTitle')}</h3>
            <p className="max-w-md text-sm text-muted-foreground">
              {tExp('emptyDescription')}
            </p>
            <Button size="sm" onClick={() => setRecordOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>{tExp('recordExpense')}</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{tExp('expenseDate')}</TableHead>
                <TableHead>{tExp('property')}</TableHead>
                <TableHead>{tExp('category')}</TableHead>
                <TableHead>{tExp('description')}</TableHead>
                <TableHead>{tExp('amount')}</TableHead>
                <TableHead className="text-end">{tCommon('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody
              className={
                expensesQuery.isPlaceholderData
                  ? 'opacity-60 transition-opacity'
                  : undefined
              }
            >
              {expenses.map((exp) => {
                const isReversed = exp.status === 'REVERSED';
                return (
                  <TableRow
                    key={exp.id}
                    className={isReversed ? 'opacity-55' : undefined}
                  >
                    <TableCell className="tabular-nums">
                      <div className="font-medium">
                        {formatCairoDate(exp.expenseDate, locale)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {tLeases(`paymentMethods.${exp.paymentMethod}`)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{exp.propertyName}</div>
                      <div className="text-xs text-muted-foreground">
                        {exp.unitNumber ?? tExp('wholeProperty')}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="neutral">
                        {tExp(`categories.${exp.category}`)}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[180px] sm:max-w-xs">
                      <div className="truncate font-medium">
                        {exp.description}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        {exp.vendor ? <span>{exp.vendor}</span> : null}
                        {isReversed ? (
                          <Badge variant="destructive">
                            <XCircle className="h-3 w-3" />
                            <span>{tExp('statuses.REVERSED')}</span>
                          </Badge>
                        ) : (
                          <Badge variant="positive">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>{tExp('statuses.POSTED')}</span>
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell
                      className={
                        isReversed
                          ? 'line-through tabular-nums'
                          : 'font-semibold text-amber-600 dark:text-amber-400 tabular-nums'
                      }
                    >
                      {formatEgp(exp.amount, locale)}
                    </TableCell>
                    <TableCell className="text-end">
                      <div className="flex items-center justify-end gap-1">
                        {exp.attachmentId ? (
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label={tExp('invoiceFile')}
                                  onClick={() =>
                                    setPreviewAttachmentId(exp.attachmentId!)
                                  }
                                />
                              }
                            >
                              <Paperclip className="h-4 w-4" />
                            </TooltipTrigger>
                            <TooltipContent>
                              {tExp('invoiceFile')}
                            </TooltipContent>
                          </Tooltip>
                        ) : null}
                        {!isReversed ? (
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label={tExp('reverseExpense')}
                                  onClick={() => setReversingExpense(exp)}
                                />
                              }
                            >
                              <RotateCcw className="h-4 w-4 text-destructive" />
                            </TooltipTrigger>
                            <TooltipContent>
                              {tExp('reverseExpense')}
                            </TooltipContent>
                          </Tooltip>
                        ) : null}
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
            isFetching={expensesQuery.isFetching}
          />
        </Card>
      )}

      <RecordExpenseDialog open={recordOpen} onOpenChange={setRecordOpen} />
      <ConfirmActionDialog
        open={Boolean(reversingExpense)}
        onOpenChange={(open) => {
          if (!open) setReversingExpense(null);
        }}
        title={tExp('reverseExpense')}
        description={tExp('reverseDescription')}
        confirmLabel={tExp('reverseExpense')}
        destructive
        requireReason
        reasonLabel={tLeases('reason')}
        loading={reverseMutation.isPending}
        onConfirm={handleConfirmReverse}
      />
      <AttachmentPreviewDialog
        open={Boolean(previewAttachmentId)}
        onOpenChange={(open) => {
          if (!open) setPreviewAttachmentId(null);
        }}
        attachment={previewAttachment}
      />
    </div>
  );
}
