'use client';

import * as React from 'react';
import {
  PaymentMethod,
  type PublicPaymentReceiptDto,
  type SupportedLocale,
} from '@eirady/shared';
import {
  AlertTriangle,
  Banknote,
  Building2,
  Calendar,
  CheckCircle2,
  CircleDollarSign,
  FileText,
  Hash,
  Landmark,
  Languages,
  MapPin,
  Printer,
  ShieldCheck,
  Smartphone,
  User,
  UserCheck,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { useParams } from 'next/navigation';
import { BrandLogoMark } from '@/components/brand/brand-logo';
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
import { API_BASE_URL } from '@/lib/api/client';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: PublicPaymentReceiptDto }
  | { status: 'expired' }
  | { status: 'not_found' }
  | { status: 'error'; message: string };

const METHOD_ICONS: Record<
  PaymentMethod,
  React.ComponentType<{ className?: string }>
> = {
  [PaymentMethod.INSTAPAY]: Smartphone,
  [PaymentMethod.CASH]: Banknote,
  [PaymentMethod.BANK_TRANSFER]: Landmark,
  [PaymentMethod.OTHER]: CircleDollarSign,
};

const METHOD_LABELS: Record<SupportedLocale, Record<PaymentMethod, string>> = {
  ar: {
    [PaymentMethod.INSTAPAY]: 'إنستاباي',
    [PaymentMethod.CASH]: 'كاش',
    [PaymentMethod.BANK_TRANSFER]: 'تحويل بنكي',
    [PaymentMethod.OTHER]: 'أخرى',
  },
  en: {
    [PaymentMethod.INSTAPAY]: 'InstaPay',
    [PaymentMethod.CASH]: 'Cash',
    [PaymentMethod.BANK_TRANSFER]: 'Bank Transfer',
    [PaymentMethod.OTHER]: 'Other',
  },
};

export default function PublicPaymentReceiptPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const appLocale = useLocale() as SupportedLocale;

  const [displayLocale, setDisplayLocale] =
    React.useState<SupportedLocale>(appLocale);
  const [state, setState] = React.useState<LoadState>({ status: 'loading' });

  const isAr = displayLocale === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';

  React.useEffect(() => {
    let active = true;
    async function load() {
      setState({ status: 'loading' });
      try {
        const res = await fetch(
          `${API_BASE_URL}/public/receipts/${encodeURIComponent(token)}`,
          { method: 'GET', cache: 'no-store' },
        );
        if (!active) return;
        if (res.status === 410) {
          setState({ status: 'expired' });
          return;
        }
        if (res.status === 404) {
          setState({ status: 'not_found' });
          return;
        }
        if (!res.ok) {
          setState({ status: 'error', message: `HTTP ${res.status}` });
          return;
        }
        const data = (await res.json()) as PublicPaymentReceiptDto;
        setState({ status: 'ready', data });
      } catch (err) {
        if (!active) return;
        setState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Network error',
        });
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [token]);

  const toggleLocale = () => {
    setDisplayLocale((prev) => (prev === 'ar' ? 'en' : 'ar'));
  };

  if (state.status === 'loading') {
    return (
      <div dir={dir} className="mx-auto min-h-dvh max-w-[780px] p-4 sm:p-8">
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <Skeleton className="h-9 w-36 rounded-lg" />
            <Skeleton className="h-9 w-32 rounded-lg" />
          </div>
          <Skeleton className="h-[580px] w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (state.status !== 'ready') {
    const title =
      state.status === 'expired'
        ? isAr
          ? 'انتهت صلاحية رابط الإيصال'
          : 'This Receipt Link Has Expired'
        : state.status === 'not_found'
          ? isAr
            ? 'رابط الإيصال غير صالح أو تم إلغاؤه'
            : 'Receipt Link Invalid or Revoked'
          : isAr
            ? 'تعذر تحميل الإيصال'
            : 'Could Not Load Receipt';

    const desc =
      state.status === 'expired'
        ? isAr
          ? 'انتهت صلاحية رابط المشاركة لهذا الإيصال. اطلب من المالك إرسال رابط جديد.'
          : 'The share link for this payment receipt has expired. Please ask the landlord for a fresh link.'
        : state.status === 'not_found'
          ? isAr
            ? 'تأكد من صحة الرابط أو اطلب من المالك إعادة مشاركة الإيصال.'
            : 'Please double-check the URL or ask the landlord to share the receipt again.'
          : state.message;

    return (
      <div
        dir={dir}
        className="flex min-h-dvh items-center justify-center bg-background p-4"
      >
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-lg font-bold text-foreground">
                {title}
              </h1>
              <p className="text-sm text-muted-foreground">{desc}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={toggleLocale}
            >
              <Languages className="h-4 w-4" />
              <span>{isAr ? 'English' : 'العربية'}</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const receipt = state.data;
  const isReversed = receipt.status === 'REVERSED';
  const unallocatedNum = Number(receipt.unallocatedAmount);
  const MethodIcon = METHOD_ICONS[receipt.paymentMethod] ?? CircleDollarSign;
  const methodLabel =
    METHOD_LABELS[displayLocale][receipt.paymentMethod] ??
    receipt.paymentMethod;

  return (
    <div
      dir={dir}
      lang={displayLocale}
      className="min-h-dvh bg-background px-3 py-5 sm:px-6 sm:py-8 print:bg-white print:p-0"
    >
      <div className="mx-auto max-w-[780px] space-y-5 print:max-w-none print:space-y-0">
        {/* Screen-only Toolbar */}
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 print:hidden">
          <div className="flex items-center gap-2.5">
            <BrandLogoMark size="sm" />
            <div className="leading-tight">
              <p className="font-display text-sm font-bold text-foreground">
                {receipt.landlordBusinessName ??
                  (isAr ? 'إيرادي' : 'Eirady')}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {isAr ? 'إيصال دفع إيجار موثّق' : 'Verified Rent Payment Receipt'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={toggleLocale}
            >
              <Languages className="h-3.5 w-3.5" />
              <span>{isAr ? 'English' : 'العربية'}</span>
            </Button>

            <Button
              type="button"
              size="sm"
              className="gap-1.5"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{isAr ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
            </Button>
          </div>
        </div>

        {/* Printable Official Financial Voucher */}
        <article className="glass-panel relative overflow-hidden rounded-2xl print:break-inside-avoid print:rounded-xl print:border print:border-slate-300 print:bg-white print:text-slate-900 print:shadow-none">
          {isReversed ? (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden"
            >
              <span className="-rotate-12 select-none rounded-xl border-4 border-destructive/25 px-8 py-2 font-display text-5xl font-black tracking-widest text-destructive/15 sm:text-7xl">
                {isAr ? 'ملغي' : 'CANCELED'}
              </span>
            </div>
          ) : null}

          <div
            className={cn(
              'h-1.5 w-full',
              isReversed
                ? 'bg-gradient-to-r from-destructive via-rose-500 to-destructive'
                : 'bg-gradient-to-r from-brand via-emerald-500 to-teal-500',
            )}
          />

          <div className="relative z-20 space-y-6 p-5 sm:p-8 print:space-y-5 print:p-6">
            {/* Voucher Header */}
            <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                {receipt.showPoweredByBranding ? (
                  <BrandLogoMark size="md" className="mt-0.5 shrink-0" />
                ) : null}
                <div>
                  <p className="text-xs font-semibold tracking-wide text-brand">
                    {receipt.landlordBusinessName
                      ? `${receipt.landlordBusinessName} — ${isAr ? 'إيصال دفع إيجار رسمي' : 'Official Rent Receipt'}`
                      : isAr
                        ? 'إيصال دفع إيجار رسمي'
                        : 'Official Rent Receipt'}
                  </p>
                  <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-foreground print:text-slate-900">
                    {isAr ? 'إيصال دفع إيجار' : 'Rent Payment Receipt'}
                  </h1>
                </div>
              </div>

              <div className="flex flex-row items-center justify-between gap-2 sm:flex-col sm:items-end">
                <div className="text-start sm:text-end">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {isAr ? 'رقم الإيصال' : 'Receipt No.'}
                  </p>
                  <p
                    className="font-mono text-sm font-bold tracking-tight text-foreground print:text-slate-900"
                    dir="ltr"
                  >
                    {receipt.receiptNumber}
                  </p>
                </div>

                {isReversed ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-3 py-1 text-xs font-semibold text-destructive">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{isAr ? 'ملغي' : 'Canceled'}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 print:border-emerald-600/40 print:text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isAr ? 'تم التسجيل' : 'Confirmed'}</span>
                  </span>
                )}
              </div>
            </header>

            {/* Reversal Alert Banner */}
            {isReversed ? (
              <div className="flex items-start gap-3 rounded-xl border border-destructive/35 bg-destructive/10 p-4 text-sm text-destructive">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    {isAr
                      ? 'تم إلغاء هذه الدفعة ولم تعد سارية'
                      : 'This payment was canceled and is no longer valid'}
                  </p>
                  {receipt.reversalReason ? (
                    <p className="text-xs opacity-90">{receipt.reversalReason}</p>
                  ) : null}
                  {receipt.reversedAt ? (
                    <p className="text-[11px] opacity-80 tabular-nums">
                      {isAr ? 'تاريخ الإلغاء' : 'Canceled on'}:{' '}
                      {formatCairoDate(
                        receipt.reversedAt.slice(0, 10),
                        displayLocale,
                      )}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Primary Amount Highlight + Payment Metadata */}
            <section className="grid gap-4 rounded-2xl border border-border/70 bg-muted/35 p-4 sm:grid-cols-12 sm:items-center sm:p-5 print:border-slate-200 print:bg-slate-50">
              <div className="space-y-1 sm:col-span-6">
                <p className="text-xs font-medium text-muted-foreground">
                  {isAr ? 'إجمالي المبلغ المستلم' : 'Total Amount Received'}
                </p>
                <p
                  className={cn(
                    'font-mono text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl',
                    isReversed
                      ? 'text-destructive line-through'
                      : 'text-emerald-600 dark:text-emerald-400 print:text-emerald-700',
                  )}
                >
                  {formatEgp(receipt.amount, displayLocale)}
                </p>
                {!isReversed ? (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {isAr ? 'المدفوع للشهور' : 'Applied to Rent'}:{' '}
                    <span className="font-semibold text-foreground print:text-slate-900">
                      {formatEgp(receipt.allocatedAmount, displayLocale)}
                    </span>
                    {unallocatedNum > 0 ? (
                      <>
                        {' · '}
                        {isAr ? 'رصيد مقدّم متبقي' : 'Advance Balance'}:{' '}
                        <span className="font-semibold text-amber-600 dark:text-amber-400">
                          {formatEgp(receipt.unallocatedAmount, displayLocale)}
                        </span>
                      </>
                    ) : null}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-2.5 border-t border-border/60 pt-3 text-xs sm:col-span-6 sm:border-s sm:border-t-0 sm:ps-5 sm:pt-0 print:border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{isAr ? 'تاريخ الاستلام' : 'Payment Date'}</span>
                  </span>
                  <span className="font-semibold text-foreground tabular-nums print:text-slate-900">
                    {formatCairoDate(receipt.paymentDate, displayLocale)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <MethodIcon className="h-3.5 w-3.5" />
                    <span>{isAr ? 'طريقة الدفع' : 'Payment Method'}</span>
                  </span>
                  <span className="font-semibold text-foreground print:text-slate-900">
                    {methodLabel}
                  </span>
                </div>

                {receipt.referenceNumber ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <Hash className="h-3.5 w-3.5" />
                      <span>
                        {isAr ? 'رقم التحويل / المرجع' : 'Reference No.'}
                      </span>
                    </span>
                    <span
                      className="font-mono font-semibold text-foreground print:text-slate-900"
                      dir="ltr"
                    >
                      {receipt.referenceNumber}
                    </span>
                  </div>
                ) : null}
              </div>
            </section>

            {/* Parties & Property Strip */}
            <section className="grid gap-4 rounded-2xl border border-border/70 p-4 sm:grid-cols-3 print:border-slate-200">
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <User className="h-3.5 w-3.5" />
                  <span>
                    {isAr
                      ? 'استلمنا من السيد / السادة'
                      : 'Received From (Tenant)'}
                  </span>
                </p>
                <p className="text-sm font-bold text-foreground print:text-slate-900">
                  {receipt.tenantName}
                </p>
              </div>

              <div className="space-y-1 border-t border-border/60 pt-3 sm:border-s sm:border-t-0 sm:ps-4 sm:pt-0 print:border-slate-200">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>{isAr ? 'المالك / المؤجر' : 'Landlord'}</span>
                </p>
                <p className="text-sm font-bold text-foreground print:text-slate-900">
                  {receipt.landlordBusinessName ?? receipt.landlordName}
                </p>
                {receipt.landlordBusinessName ? (
                  <p className="text-xs text-muted-foreground">
                    {receipt.landlordName}
                  </p>
                ) : null}
                {receipt.landlordPhone ? (
                  <p className="font-mono text-xs text-muted-foreground" dir="ltr">
                    {receipt.landlordPhone}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1 border-t border-border/60 pt-3 sm:border-s sm:border-t-0 sm:ps-4 sm:pt-0 print:border-slate-200">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>{isAr ? 'العقار والوحدة' : 'Property & Unit'}</span>
                </p>
                <p className="text-sm font-bold text-foreground print:text-slate-900">
                  {receipt.propertyName}
                </p>
                <span className="inline-flex items-center rounded-md bg-brand-subtle px-2 py-0.5 text-xs font-semibold text-brand">
                  {receipt.unitNumber}
                </span>
                <p className="inline-flex items-start gap-1 text-[11px] text-muted-foreground">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>
                    {receipt.propertyAddress}, {receipt.propertyCity}
                  </span>
                </p>
              </div>
            </section>

            {/* Allocated Rent Months Table */}
            {!isReversed ? (
              <section className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-brand" />
                  <h2 className="text-sm font-bold text-foreground print:text-slate-900">
                    {isAr
                      ? 'الشهور المدفوعة بهذه الدفعة'
                      : 'Months Covered by This Payment'}
                  </h2>
                </div>

                {receipt.allocations.length > 0 ? (
                  <div className="overflow-hidden rounded-xl border border-border/70 print:border-slate-200">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40 print:bg-slate-50">
                          <TableHead>
                            {isAr ? 'فترة الإيجار' : 'Rent Period'}
                          </TableHead>
                          <TableHead>
                            {isAr ? 'تاريخ الاستحقاق' : 'Due Date'}
                          </TableHead>
                          <TableHead className="text-end">
                            {isAr ? 'قيمة القسط' : 'Scheduled Rent'}
                          </TableHead>
                          <TableHead className="text-end">
                            {isAr ? 'المبلغ المدفوع' : 'Applied'}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {receipt.allocations.map((alloc, idx) => (
                          <TableRow key={`${alloc.periodStart}-${idx}`}>
                            <TableCell className="text-xs font-medium tabular-nums">
                              {formatCairoDate(alloc.periodStart, displayLocale)}{' '}
                              → {formatCairoDate(alloc.periodEnd, displayLocale)}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground tabular-nums">
                              {formatCairoDate(alloc.dueDate, displayLocale)}
                            </TableCell>
                            <TableCell className="text-end font-mono text-xs tabular-nums">
                              {formatEgp(alloc.scheduleAmountDue, displayLocale)}
                            </TableCell>
                            <TableCell className="text-end font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums print:text-emerald-700">
                              {formatEgp(alloc.allocatedAmount, displayLocale)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <p className="rounded-xl border border-border/70 bg-muted/30 p-3.5 text-xs text-muted-foreground">
                    {isAr
                      ? 'المبلغ ده اتحفظ بالكامل كرصيد مقدّم على العقد ده للشهور الجاية.'
                      : 'The full amount is saved as an advance balance on this lease for upcoming months.'}
                  </p>
                )}
              </section>
            ) : null}

            {/* Optional Notes */}
            {receipt.notes ? (
              <section className="rounded-xl border border-border/60 bg-muted/25 p-3.5 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground print:text-slate-900">
                  {isAr ? 'ملاحظات' : 'Notes'}:{' '}
                </span>
                <span>{receipt.notes}</span>
              </section>
            ) : null}
          </div>

          {/* Footer Verification Bar */}
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/30 px-5 py-3.5 text-[11px] text-muted-foreground sm:px-8 print:border-slate-200 print:bg-slate-50">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-brand" />
              <span>
                {receipt.showPoweredByBranding
                  ? isAr
                    ? 'إيصال إلكتروني صادر من منصة إيرادي — محفوظ في سجل المالك.'
                    : 'Electronically issued via Eirady — saved in the landlord’s records.'
                  : isAr
                    ? 'إيصال دفع إيجار إلكتروني محفوظ في سجل المالك.'
                    : 'Official electronic rent receipt saved in the landlord’s records.'}
              </span>
            </div>
            <span className="font-mono" dir="ltr">
              {receipt.receiptNumber}
            </span>
          </footer>
        </article>
      </div>
    </div>
  );
}
