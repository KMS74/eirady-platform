'use client';

import * as React from 'react';
import { PaymentMethod, type SupportedLocale } from '@eirady/shared';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  CircleDollarSign,
  Copy,
  Eye,
  FileSignature,
  FileText,
  Hash,
  Landmark,
  MapPin,
  MessageCircle,
  Paperclip,
  Printer,
  ShieldCheck,
  Smartphone,
  User,
  UserCheck,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import { AttachmentPreviewDialog } from '@/components/ui/attachment-preview-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePaymentDetail } from '@/features/payments/hooks';
import { ShareReceiptDialog } from '@/features/payments/share-receipt-dialog';
import {
  buildPublicReceiptUrl,
  buildWhatsAppReceiptSummary,
  getPaymentReceiptShortNo,
} from '@/features/payments/whatsapp-receipt';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';

const METHOD_ICONS: Record<
  PaymentMethod,
  React.ComponentType<{ className?: string }>
> = {
  [PaymentMethod.INSTAPAY]: Smartphone,
  [PaymentMethod.CASH]: Banknote,
  [PaymentMethod.BANK_TRANSFER]: Landmark,
  [PaymentMethod.OTHER]: CircleDollarSign,
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function PaymentReceiptPage() {
  const params = useParams<{ id: string }>();
  const paymentId = params.id;
  const locale = useLocale() as SupportedLocale;
  const tApp = useTranslations('app');
  const tPay = useTranslations('payments');
  const tLeases = useTranslations('leases');
  const tSched = useTranslations('rentSchedules');
  const tCommon = useTranslations('common');
  const [proofPreviewOpen, setProofPreviewOpen] = React.useState(false);
  const [shareOpen, setShareOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const {
    data: payment,
    isLoading,
    isError,
    refetch,
  } = usePaymentDetail(paymentId);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[780px] space-y-5">
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-28 rounded-lg" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-32 rounded-lg" />
            <Skeleton className="h-9 w-32 rounded-lg" />
          </div>
        </div>
        <Skeleton className="h-[640px] w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !payment) {
    return (
      <Card className="mx-auto max-w-2xl">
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
  const MethodIcon = METHOD_ICONS[payment.paymentMethod] ?? CircleDollarSign;
  const receiptShortNo = getPaymentReceiptShortNo(payment.id);
  const isReversed = payment.status === 'REVERSED';
  const unallocatedNum = Number(payment.unallocatedAmount);
  const activeShareUrl = payment.hasActiveReceiptShareLink
    ? buildPublicReceiptUrl(payment.receiptShareToken)
    : null;

  const handleCopyWhatsApp = async () => {
    await navigator.clipboard.writeText(
      buildWhatsAppReceiptSummary(payment, locale, activeShareUrl),
    );
    setCopied(true);
    toast.success(tPay('copiedWhatsApp'));
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-[780px] space-y-5 print:max-w-none print:space-y-0">
      {/* Screen-only Action Toolbar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Button
            render={<Link href="/payments" />}
            nativeButton={false}
            variant="ghost"
            size="sm"
            className="gap-1.5 px-2"
          >
            <BackIcon className="h-4 w-4" />
            <span>{tCommon('back')}</span>
          </Button>
          <span className="h-4 w-px bg-border" />
          <Button
            render={<Link href={`/leases/${payment.leaseId}`} />}
            nativeButton={false}
            variant="ghost"
            size="sm"
            className="gap-1.5 px-2 text-muted-foreground hover:text-foreground"
          >
            <FileSignature className="h-3.5 w-3.5" />
            <span>{tPay('receipt.viewLease')}</span>
          </Button>
          {payment.receiptSharedAt && !isReversed ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 tabular-nums">
              <CheckCircle2 className="h-3 w-3" />
              <span>
                {tPay('share.sharedOnShort', {
                  date: formatCairoDate(
                    payment.receiptSharedAt.slice(0, 10),
                    locale,
                  ),
                })}
              </span>
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isReversed ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => void handleCopyWhatsApp()}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>
                  {copied ? tPay('receipt.copied') : tPay('copyWhatsApp')}
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShareOpen(true)}
                className="gap-1.5 border-emerald-500/35 text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{tPay('receipt.shareWhatsApp')}</span>
              </Button>
            </>
          ) : payment.hasActiveReceiptShareLink ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShareOpen(true)}
              className="gap-1.5 border-destructive/35 text-destructive hover:bg-destructive/10"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>{tPay('share.manageReversedLink')}</span>
            </Button>
          ) : null}

          <Button
            type="button"
            size="sm"
            className="gap-1.5"
            onClick={() => window.print()}
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{tPay('printReceipt')}</span>
          </Button>
        </div>
      </div>

      {/* Formal Printable Financial Voucher / Report */}
      <article className="glass-panel relative overflow-hidden rounded-2xl print:break-inside-avoid print:rounded-xl print:border print:border-slate-300 print:bg-white print:text-slate-900 print:shadow-none">
        {/* Subtle Reversed Watermark Stamp */}
        {isReversed ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden"
          >
            <span className="-rotate-12 select-none rounded-xl border-4 border-destructive/20 px-8 py-2 font-display text-5xl font-black tracking-widest text-destructive/15 sm:text-7xl">
              {tPay('receipt.reversedStamp')}
            </span>
          </div>
        ) : null}

        {/* 1. Architectural Branded Header Band */}
        <header className="relative bg-sidebar px-4 py-5 text-white sm:px-9 sm:py-7 print:bg-slate-900 print:px-6 print:py-4 print:text-white">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center print:flex-row print:items-center print:gap-3">
            <div className="flex items-center gap-3.5 print:gap-3">
              {payment.showPoweredByBranding ? (
                <BrandLogoMark size="lg" className="print:h-9 print:w-9" />
              ) : null}
              <div>
                <p className="text-xs font-medium text-emerald-300/90 print:text-[11px]">
                  {payment.landlordBusinessName
                    ? `${payment.landlordBusinessName} — ${tPay('receipt.officialSubtitle')}`
                    : payment.showPoweredByBranding
                      ? `${tApp('brand')} — ${tPay('receipt.officialSubtitle')}`
                      : `${payment.landlordName} — ${tPay('receipt.officialSubtitle')}`}
                </p>
                <h1 className="mt-0.5 font-display text-xl font-bold tracking-tight text-white sm:text-2xl print:text-lg">
                  {tPay('receiptTitle')}
                </h1>
              </div>
            </div>

            <div className="flex flex-row items-center justify-between gap-3 border-t border-white/10 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 print:flex-col print:items-end print:gap-1.5 print:border-t-0 print:pt-0">
              <div className="text-start sm:text-end print:text-end">
                <p className="text-[11px] text-white/60">
                  {tPay('receiptNumber')}
                </p>
                <p
                  className="font-mono text-sm font-bold tracking-wider text-white print:text-xs"
                  dir="ltr"
                >
                  {receiptShortNo}
                </p>
              </div>

              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold print:px-2.5 print:py-0.5 print:text-[11px]',
                  isReversed
                    ? 'bg-red-500/20 text-red-200 ring-1 ring-red-400/40'
                    : 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40',
                )}
              >
                {isReversed ? (
                  <AlertTriangle className="h-3.5 w-3.5" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>{tPay(`statuses.${payment.status}`)}</span>
              </span>
            </div>
          </div>
        </header>

        {/* Body Content */}
        <div className="relative z-20 space-y-6 px-4 py-6 sm:space-y-7 sm:px-9 sm:py-8 print:space-y-4 print:px-6 print:py-4">
          {/* Reversed Audit Notice */}
          {isReversed ? (
            <div className="flex items-start gap-3 rounded-xl border border-destructive/35 bg-destructive/10 p-4 text-sm text-destructive dark:text-red-300 print:border-red-300 print:bg-red-50 print:p-3 print:text-xs print:text-red-800">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 print:h-4 print:w-4" />
              <div className="space-y-1">
                <p className="font-semibold">{tPay('reversedBanner')}</p>
                {payment.reversalReason ? (
                  <p className="text-xs opacity-90">{payment.reversalReason}</p>
                ) : null}
                {payment.reversedAt ? (
                  <p className="text-[11px] opacity-80 tabular-nums">
                    {tPay('receipt.reversedAtLabel')}:{' '}
                    {formatCairoDate(payment.reversedAt.slice(0, 10), locale)}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* 2. Hero Amount & Transaction Meta Band */}
          <section className="grid gap-5 rounded-xl border border-border bg-muted/30 p-5 sm:grid-cols-12 sm:items-center sm:p-6 print:grid-cols-12 print:items-center print:gap-4 print:border-slate-200 print:bg-slate-50 print:p-4">
            <div className="space-y-1.5 sm:col-span-6 print:col-span-6 print:space-y-1">
              <p className="text-xs font-medium text-muted-foreground print:text-[11px] print:text-slate-500">
                {tPay('receipt.amountReceived')}
              </p>
              <p
                className={cn(
                  'break-words font-display text-3xl font-bold tracking-tight tabular-nums sm:text-4xl print:text-2xl',
                  isReversed
                    ? 'text-destructive line-through opacity-80'
                    : 'text-emerald-700 dark:text-emerald-400 print:text-emerald-700',
                )}
              >
                {formatEgp(payment.amount, locale)}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground tabular-nums print:pt-0 print:text-[11px] print:text-slate-600">
                <span>
                  {tPay('allocatedAmount')}:{' '}
                  <strong className="font-semibold text-foreground print:text-slate-900">
                    {formatEgp(payment.allocatedAmount, locale)}
                  </strong>
                </span>
                {unallocatedNum > 0 ? (
                  <span className="text-amber-700 dark:text-amber-400 print:text-amber-700">
                    {tPay('unallocatedCredit')}:{' '}
                    <strong className="font-semibold">
                      {formatEgp(payment.unallocatedAmount, locale)}
                    </strong>
                  </span>
                ) : null}
              </div>
            </div>

            <div className="grid gap-2.5 border-t border-border/80 pt-4 text-xs sm:col-span-6 sm:border-s sm:border-t-0 sm:ps-5 sm:pt-0 print:col-span-6 print:gap-1.5 print:border-s print:border-t-0 print:border-slate-200 print:ps-4 print:pt-0 print:text-[11px]">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground print:text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{tPay('receipt.issuedOn')}</span>
                </span>
                <span className="font-semibold text-foreground tabular-nums print:text-slate-900">
                  {formatCairoDate(payment.paymentDate, locale)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground print:text-slate-500">
                  <MethodIcon className="h-3.5 w-3.5" />
                  <span>{tPay('receipt.methodLabel')}</span>
                </span>
                <span className="font-semibold text-foreground print:text-slate-900">
                  {tLeases(`paymentMethods.${payment.paymentMethod}`)}
                </span>
              </div>

              {payment.referenceNumber ? (
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-muted-foreground print:text-slate-500">
                    <Hash className="h-3.5 w-3.5" />
                    <span>{tPay('referenceNumber')}</span>
                  </span>
                  <span
                    className="min-w-0 break-all text-end font-mono text-xs font-semibold text-foreground print:text-[11px] print:text-slate-900"
                    dir="ltr"
                  >
                    {payment.referenceNumber}
                  </span>
                </div>
              ) : null}
            </div>
          </section>

          {/* 3. Parties & Leased Unit Hairline Strip */}
          <section className="grid divide-y divide-border/80 rounded-xl border border-border/80 md:grid-cols-3 md:divide-x md:divide-y-0 rtl:md:divide-x-reverse print:grid-cols-3 print:divide-x print:divide-y-0 print:border-slate-200 print:divide-slate-200 rtl:print:divide-x-reverse">
            {/* Received From (Tenant) */}
            <div className="space-y-1.5 p-4 print:space-y-1 print:p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground print:text-[11px] print:text-slate-500">
                <User className="h-3.5 w-3.5 text-brand" />
                <span>{tPay('receivedFrom')}</span>
              </p>
              <p className="text-sm font-semibold text-foreground print:text-xs print:text-slate-900">
                <Link
                  href={`/tenants/${payment.tenantId}`}
                  className="hover:text-brand hover:underline print:no-underline"
                >
                  {payment.tenantName}
                </Link>
              </p>
              <p className="text-xs text-muted-foreground tabular-nums print:text-[11px] print:text-slate-600">
                <span dir="ltr" className="inline-block">
                  {payment.tenantPhone}
                </span>
              </p>
            </div>

            {/* Received By (Landlord) */}
            <div className="space-y-1.5 p-4 print:space-y-1 print:p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground print:text-[11px] print:text-slate-500">
                <UserCheck className="h-3.5 w-3.5 text-brand" />
                <span>{tPay('receivedBy')}</span>
              </p>
              {payment.landlordBusinessName ? (
                <p className="text-sm font-bold text-foreground print:text-xs print:text-slate-900">
                  {payment.landlordBusinessName}
                </p>
              ) : null}
              <p className="text-sm font-semibold text-foreground print:text-xs print:text-slate-900">
                {payment.landlordName}
              </p>
              {payment.landlordPhone ? (
                <p className="text-xs text-muted-foreground tabular-nums print:text-[11px] print:text-slate-600">
                  <span dir="ltr" className="inline-block">
                    {payment.landlordPhone}
                  </span>
                </p>
              ) : null}
            </div>

            {/* Property & Unit */}
            <div className="space-y-1.5 p-4 print:space-y-1 print:p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground print:text-[11px] print:text-slate-500">
                <Building2 className="h-3.5 w-3.5 text-brand" />
                <span>{tPay('propertyUnit')}</span>
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-semibold text-foreground print:text-xs print:text-slate-900">
                  {payment.propertyName}
                </span>
                <span className="rounded bg-brand-subtle px-1.5 py-0.5 text-[11px] font-semibold text-brand print:bg-emerald-50 print:text-[10px] print:text-emerald-800">
                  {payment.unitNumber}
                </span>
              </div>
              <p className="flex items-start gap-1 text-xs text-muted-foreground print:text-[11px] print:text-slate-600">
                <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                <span>
                  {payment.propertyAddress}, {payment.propertyCity}
                </span>
              </p>
            </div>
          </section>

          {/* 4. Settled Rent Schedules Financial Statement */}
          <section className="space-y-3 print:space-y-2">
            <h2 className="text-sm font-semibold text-foreground print:text-xs print:text-slate-900">
              {tPay('settledSchedules')}
            </h2>

            {payment.allocations.length > 0 ? (
              <div className="overflow-hidden rounded-xl border border-border print:border-slate-200">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40 print:bg-slate-100">
                      <TableHead className="text-xs font-semibold print:h-8 print:py-1.5 print:text-[11px]">
                        {tSched('rentalPeriod')}
                      </TableHead>
                      <TableHead className="text-xs font-semibold print:h-8 print:py-1.5 print:text-[11px]">
                        {tSched('dueDate')}
                      </TableHead>
                      <TableHead className="text-xs font-semibold print:h-8 print:py-1.5 print:text-[11px]">
                        {tSched('amountDue')}
                      </TableHead>
                      <TableHead className="text-end text-xs font-semibold print:h-8 print:py-1.5 print:text-[11px]">
                        {tPay('allocatedAmount')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payment.allocations.map((alloc) => (
                      <TableRow
                        key={alloc.id}
                        className={cn(
                          'border-border/70 print:border-slate-200',
                          alloc.isReversed && 'opacity-50 line-through',
                        )}
                      >
                        <TableCell className="text-xs font-medium tabular-nums print:py-1.5 print:text-[11px]">
                          {formatCairoDate(alloc.periodStart, locale)} —{' '}
                          {formatCairoDate(alloc.periodEnd, locale)}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums print:py-1.5 print:text-[11px] print:text-slate-600">
                          {formatCairoDate(alloc.dueDate, locale)}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground tabular-nums print:py-1.5 print:text-[11px] print:text-slate-600">
                          {formatEgp(alloc.scheduleAmountDue, locale)}
                        </TableCell>
                        <TableCell className="text-end text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400 print:py-1.5 print:text-[11px] print:text-emerald-700">
                          {formatEgp(alloc.allocatedAmount, locale)}
                        </TableCell>
                      </TableRow>
                    ))}

                    {/* Statement Total Row */}
                    <TableRow className="border-t-2 border-border bg-muted/35 font-semibold hover:bg-muted/35 print:border-slate-300 print:bg-slate-50">
                      <TableCell
                        colSpan={3}
                        className="text-xs print:py-2 print:text-[11px]"
                      >
                        {tPay('receipt.totalAllocated')}
                      </TableCell>
                      <TableCell className="text-end text-sm font-bold text-foreground tabular-nums print:py-2 print:text-xs print:text-slate-900">
                        {formatEgp(payment.allocatedAmount, locale)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-4 py-3.5 text-xs text-amber-900 dark:text-amber-300 print:border-amber-300 print:bg-amber-50 print:px-3 print:py-2.5 print:text-[11px] print:text-amber-900">
                {tPay('receipt.advanceCreditNote')}
              </div>
            )}
          </section>

          {/* 5. Attached Transfer Proof (Screen Interactive / Print Text Ref) */}
          {payment.receiptAttachment ? (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/25 px-4 py-3 print:border-slate-200 print:bg-white print:px-3 print:py-2">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-brand print:h-7 print:w-7 print:border-slate-200">
                  {payment.receiptAttachment.mimeType === 'application/pdf' ? (
                    <FileText className="h-4 w-4 print:h-3.5 print:w-3.5" />
                  ) : (
                    <Paperclip className="h-4 w-4 print:h-3.5 print:w-3.5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground print:text-[11px] print:text-slate-900">
                    {tPay('receipt.attachedProofTitle')}
                  </p>
                  <p className="truncate text-xs text-muted-foreground tabular-nums print:text-[10px] print:text-slate-600">
                    {payment.receiptAttachment.originalName} (
                    {formatFileSize(payment.receiptAttachment.sizeBytes)})
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 print:hidden"
                onClick={() => setProofPreviewOpen(true)}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>{tPay('receipt.openProof')}</span>
              </Button>
            </section>
          ) : null}

          {/* 6. Notes */}
          {payment.notes ? (
            <section className="space-y-1.5 border-s-2 border-brand/50 ps-4 print:space-y-0.5 print:ps-3">
              <p className="text-xs font-semibold text-muted-foreground print:text-[11px] print:text-slate-500">
                {tCommon('notes')}
              </p>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground print:text-xs print:text-slate-800">
                {payment.notes}
              </p>
            </section>
          ) : null}
        </div>

        {/* 7. Formal Verification Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/25 px-4 py-4 text-[11px] text-muted-foreground sm:px-9 print:border-slate-200 print:bg-slate-50 print:px-6 print:py-2.5 print:text-[10px] print:text-slate-500">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
            <span>
              {payment.showPoweredByBranding
                ? `${tPay('receipt.footerVerification')} • ${tPay('receipt.poweredByEirady')}`
                : tPay('receipt.footerVerificationBranded')}
            </span>
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            <span className="font-mono" dir="ltr">
              {receiptShortNo}
            </span>
          </div>
        </footer>
      </article>

      <AttachmentPreviewDialog
        open={proofPreviewOpen && Boolean(payment.receiptAttachment)}
        onOpenChange={setProofPreviewOpen}
        attachment={
          payment.receiptAttachment
            ? {
                id: payment.receiptAttachment.id,
                name: payment.receiptAttachment.originalName,
                mimeType: payment.receiptAttachment.mimeType,
                sizeBytes: payment.receiptAttachment.sizeBytes,
                previewUrl: payment.receiptAttachment.downloadUrl ?? undefined,
                downloadUrl: payment.receiptAttachment.downloadUrl ?? undefined,
              }
            : null
        }
      />

      <ShareReceiptDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        payment={payment}
      />
    </div>
  );
}
