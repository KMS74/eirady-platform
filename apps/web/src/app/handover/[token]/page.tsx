'use client';

import * as React from 'react';
import {
  getInspectionItemLabel,
  getInspectionRoomLabel,
  InspectionType,
  type InspectionPhotoDto,
  type PublicInspectionViewDto,
  type SupportedLocale,
} from '@eirady/shared';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Gauge,
  KeyRound,
  Languages,
  Loader2,
  PenLine,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  InspectionConditionBadge,
  InspectionPhotoLightbox,
} from '@/features/inspections/condition-badge';
import { SignaturePad } from '@/features/inspections/signature-pad';
import { API_BASE_URL } from '@/lib/api/client';
import { cn, formatCairoDate, formatEgp } from '@/lib/utils';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; data: PublicInspectionViewDto }
  | { status: 'expired' }
  | { status: 'not_found' }
  | { status: 'error'; message: string };

export default function PublicHandoverSignoffPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const appLocale = useLocale() as SupportedLocale;
  const t = useTranslations('inspections');

  const [displayLocale, setDisplayLocale] =
    React.useState<SupportedLocale>(appLocale);
  const [state, setState] = React.useState<LoadState>({ status: 'loading' });
  const [lightboxPhoto, setLightboxPhoto] =
    React.useState<InspectionPhotoDto | null>(null);

  const [signerName, setSignerName] = React.useState('');
  const [comment, setComment] = React.useState('');
  const [signatureDataUrl, setSignatureDataUrl] = React.useState<string | null>(
    null,
  );
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    async function load() {
      setState({ status: 'loading' });
      try {
        const res = await fetch(
          `${API_BASE_URL}/public/inspections/${encodeURIComponent(token)}`,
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
        const data = (await res.json()) as PublicInspectionViewDto;
        setState({ status: 'ready', data });
        setSignerName(data.tenantName);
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

  const handleAcknowledge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state.status !== 'ready') return;
    if (!signerName.trim() || !signatureDataUrl) return;

    setSubmitting(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/public/inspections/${encodeURIComponent(token)}/acknowledge`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            signerName: signerName.trim(),
            comment: comment.trim() || undefined,
            signatureDataUrl,
          }),
        },
      );
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        throw new Error(body.message || `HTTP ${res.status}`);
      }
      const updated = (await res.json()) as PublicInspectionViewDto;
      setState({ status: 'ready', data: updated });
      toast.success(
        displayLocale === 'ar'
          ? 'تم حفظ توقيعك وإقرار الاستلام بنجاح.'
          : 'Your signature and acknowledgement have been recorded.',
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : displayLocale === 'ar'
            ? 'تعذر حفظ التوقيع، حاول مرة أخرى.'
            : 'Could not submit signature. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isAr = displayLocale === 'ar';

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen bg-background text-foreground"
    >
      {/* Top Public Brand Bar */}
      <header className="sticky top-0 z-20 border-b border-border/70 bg-card/90 backdrop-blur-md print:static print:border-b print:bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-xl bg-brand text-brand-foreground">
              <Building2 className="size-4" />
            </div>
            <div>
              <p className="font-display text-sm font-bold tracking-tight">
                {isAr ? 'إيرادي — محضر حالة الوحدة' : 'Eirady — Unit Handover Report'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {isAr
                  ? 'نسخة موثّقة للمراجعة والتوقيع الإلكتروني'
                  : 'Verified handover record for tenant review & sign-off'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setDisplayLocale((prev) => (prev === 'ar' ? 'en' : 'ar'))
              }
            >
              <Languages className="size-3.5" />
              <span>{isAr ? 'English' : 'العربية'}</span>
            </Button>
            {state.status === 'ready' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
              >
                <Printer className="size-3.5" />
                <span className="hidden sm:inline">{t('printReport')}</span>
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-4xl flex-col gap-5 px-4 py-6">
        {state.status === 'loading' ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-80 rounded-2xl" />
          </div>
        ) : state.status === 'expired' || state.status === 'not_found' ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
              <AlertTriangle className="size-10 text-amber-500" />
              <h1 className="font-display text-lg font-bold">
                {state.status === 'expired'
                  ? isAr
                    ? 'انتهت صلاحية رابط المحضر'
                    : 'Handover link has expired'
                  : isAr
                    ? 'الرابط غير صالح أو تم إلغاؤه'
                    : 'Invalid or revoked handover link'}
              </h1>
              <p className="max-w-md text-xs text-muted-foreground">
                {isAr
                  ? 'يرجى التواصل مع المالك لإرسال رابط مشاركة جديد لمراجعة المحضر.'
                  : 'Please ask the landlord to generate and share a new handover link.'}
              </p>
            </CardContent>
          </Card>
        ) : state.status === 'error' ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
              <AlertTriangle className="size-8 text-destructive" />
              <p className="text-sm font-medium text-destructive">
                {state.message}
              </p>
            </CardContent>
          </Card>
        ) : (
          (() => {
            const data = state.data;
            const isMoveIn = data.type === InspectionType.MOVE_IN;
            const hasPrepaid = Boolean(
              data.electricityCardBalance !== null ||
                data.waterCardBalance !== null ||
                data.gasCardBalance !== null ||
                data.electricityCardHandedOver !== null ||
                data.waterCardHandedOver !== null ||
                data.gasCardHandedOver !== null,
            );

            return (
              <>
                {/* Report Summary Header */}
                <Card>
                  <CardContent className="flex flex-col gap-3 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h1 className="font-display text-xl font-bold">
                            {data.type === InspectionType.MOVE_IN
                              ? isAr
                                ? 'محضر استلام الوحدة'
                                : 'Move-In Inspection'
                              : data.type === InspectionType.MOVE_OUT
                                ? isAr
                                  ? 'محضر تسليم الوحدة'
                                  : 'Move-Out Inspection'
                                : isAr
                                  ? 'فحص دوري للوحدة'
                                  : 'Periodic Unit Inspection'}{' '}
                            — <bdi>{data.unitNumber}</bdi>
                          </h1>
                          {data.tenantSignedAt ? (
                            <Badge
                              variant="neutral"
                              className="gap-1 border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            >
                              <CheckCircle2 className="size-3.5" />
                              <span>
                                {isAr ? 'موقّع من المستأجر' : 'Tenant Signed'}
                              </span>
                            </Badge>
                          ) : (
                            <Badge
                              variant="neutral"
                              className="gap-1 border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-200"
                            >
                              <PenLine className="size-3.5" />
                              <span>
                                {isAr ? 'بانتظار توقيعك' : 'Awaiting Signature'}
                              </span>
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground sm:text-sm">
                          <bdi>{data.propertyName}</bdi> •{' '}
                          <bdi>{data.landlordName}</bdi> •{' '}
                          <bdi className="tabular-nums">
                            {formatCairoDate(data.inspectedAt, displayLocale)}
                          </bdi>
                        </p>
                      </div>
                    </div>

                    {data.revisionNumber > 1 && data.lastReopenReason ? (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                        {isAr
                          ? `نسخة معدّلة #${data.revisionNumber} — سبب التعديل: ${data.lastReopenReason}`
                          : `Amended Revision #${data.revisionNumber} — Reason: ${data.lastReopenReason}`}
                      </div>
                    ) : null}
                  </CardContent>
                </Card>

                {/* Meters, Keys & Prepaid Cards */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Gauge className="size-4 text-brand" />
                      <span>
                        {isAr
                          ? 'قراءات العدادات والمفاتيح'
                          : 'Utility Meters & Keys'}
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-xl bg-muted/35 p-3">
                        <p className="text-[11px] text-muted-foreground">
                          {isAr ? 'عداد الكهرباء' : 'Electricity'}
                        </p>
                        <p className="mt-0.5 font-semibold tabular-nums">
                          {data.electricityMeter
                            ? `${data.electricityMeter} kWh`
                            : '—'}
                        </p>
                      </div>
                      <div className="rounded-xl bg-muted/35 p-3">
                        <p className="text-[11px] text-muted-foreground">
                          {isAr ? 'عداد المياه' : 'Water'}
                        </p>
                        <p className="mt-0.5 font-semibold tabular-nums">
                          {data.waterMeter ? `${data.waterMeter} m³` : '—'}
                        </p>
                      </div>
                      <div className="rounded-xl bg-muted/35 p-3">
                        <p className="text-[11px] text-muted-foreground">
                          {isAr ? 'عداد الغاز' : 'Gas'}
                        </p>
                        <p className="mt-0.5 font-semibold tabular-nums">
                          {data.gasMeter ? `${data.gasMeter} m³` : '—'}
                        </p>
                      </div>
                      <div className="rounded-xl bg-muted/35 p-3">
                        <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <KeyRound className="size-3" />
                          <span>{isAr ? 'المفاتيح' : 'Keys'}</span>
                        </p>
                        <p className="mt-0.5 font-semibold tabular-nums">
                          {data.keysCount ?? '—'}
                        </p>
                      </div>
                    </div>

                    {hasPrepaid ? (
                      <div className="rounded-xl border border-border/75 bg-muted/20 p-3">
                        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
                          <CreditCard className="size-3.5 text-brand" />
                          <span>
                            {isAr
                              ? 'كروت العدادات مسبقة الدفع'
                              : 'Prepaid Utility Cards'}
                          </span>
                        </p>
                        <div className="grid gap-2 text-xs sm:grid-cols-3">
                          {[
                            {
                              label: isAr ? 'كارت الكهرباء' : 'Electricity Card',
                              bal: data.electricityCardBalance,
                              handed: data.electricityCardHandedOver,
                            },
                            {
                              label: isAr ? 'كارت المياه' : 'Water Card',
                              bal: data.waterCardBalance,
                              handed: data.waterCardHandedOver,
                            },
                            {
                              label: isAr ? 'كارت الغاز' : 'Gas Card',
                              bal: data.gasCardBalance,
                              handed: data.gasCardHandedOver,
                            },
                          ].map((c) => (
                            <div
                              key={c.label}
                              className="rounded-lg bg-card p-2.5"
                            >
                              <p className="text-[11px] text-muted-foreground">
                                {c.label}
                              </p>
                              <p className="font-semibold tabular-nums">
                                {c.bal !== null
                                  ? formatEgp(c.bal, displayLocale)
                                  : '—'}
                              </p>
                              {c.handed !== null ? (
                                <p
                                  className={cn(
                                    'text-[11px]',
                                    c.handed
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-muted-foreground',
                                  )}
                                >
                                  {c.handed
                                    ? isAr
                                      ? '✓ تم تسليم الكارت'
                                      : '✓ Card handed over'
                                    : isAr
                                      ? '✗ لم يُسلّم الكارت'
                                      : '✗ Card not handed over'}
                                </p>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {data.generalNotes ? (
                      <p className="rounded-xl bg-muted/30 p-3 text-xs leading-relaxed">
                        {data.generalNotes}
                      </p>
                    ) : null}

                    {data.generalPhotos.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {data.generalPhotos.map((photo) => (
                          <button
                            key={photo.id}
                            type="button"
                            onClick={() => setLightboxPhoto(photo)}
                            className="size-20 overflow-hidden rounded-xl border border-border bg-muted/40"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={photo.downloadUrl}
                              alt={photo.originalName}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </CardContent>
                </Card>

                {/* Checklist Items */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <FileText className="size-4 text-brand" />
                      <span>
                        {isAr ? 'قائمة فحص حالة الوحدة' : 'Unit Condition Checklist'}
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-2.5">
                    {data.items.map((item, idx) => {
                      const label = getInspectionItemLabel(
                        item.areaKey,
                        item.label,
                        displayLocale,
                      );
                      const roomLabel = getInspectionRoomLabel(
                        item.room,
                        displayLocale,
                      );
                      return (
                        <div
                          key={item.id}
                          className="flex flex-col gap-2 rounded-xl border border-border/75 bg-card/70 p-3 print:break-inside-avoid"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="flex size-6 items-center justify-center rounded-md bg-muted text-[11px] font-semibold tabular-nums">
                                {idx + 1}
                              </span>
                              <span className="text-sm font-semibold">
                                {label}
                              </span>
                              {roomLabel ? (
                                <Badge variant="neutral" className="text-[11px]">
                                  {roomLabel}
                                </Badge>
                              ) : null}
                              {item.quantity ? (
                                <Badge
                                  variant="neutral"
                                  className="text-[11px] tabular-nums"
                                >
                                  {isAr
                                    ? `الكمية: ${item.quantity}`
                                    : `Qty: ${item.quantity}`}
                                </Badge>
                              ) : null}
                            </div>
                            <InspectionConditionBadge condition={item.condition} />
                          </div>
                          {item.notes ? (
                            <p className="text-xs text-muted-foreground">
                              {item.notes}
                            </p>
                          ) : null}
                          {item.photos.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {item.photos.map((photo) => (
                                <button
                                  key={photo.id}
                                  type="button"
                                  onClick={() => setLightboxPhoto(photo)}
                                  className="size-16 overflow-hidden rounded-lg border border-border"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={photo.downloadUrl}
                                    alt={photo.originalName}
                                    className="h-full w-full object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                {/* Addendums (if any) */}
                {data.addendums.length > 0 ? (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">
                        {isAr ? 'ملاحق إضافية' : 'Addendums'}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2.5">
                      {data.addendums.map((add, idx) => (
                        <div
                          key={add.id}
                          className="rounded-xl border border-border/75 bg-muted/25 p-3 text-xs"
                        >
                          <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
                            <span>#{idx + 1}</span>
                            <span className="tabular-nums">
                              {formatCairoDate(
                                add.createdAt.slice(0, 10),
                                displayLocale,
                              )}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap">{add.note}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                ) : null}

                {/* Tenant Digital Acknowledgement & Signature */}
                <Card className="border-brand/30">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <ShieldCheck className="size-4 text-brand" />
                      <span>
                        {isAr
                          ? 'إقرار وتوقيع المستأجر الإلكتروني'
                          : 'Tenant Digital Acknowledgement & Signature'}
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {data.tenantSignedAt ? (
                      <div className="flex flex-col gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4">
                        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                          <CheckCircle2 className="size-4 shrink-0" />
                          <span>
                            {isAr
                              ? `تم التوقيع والإقرار بواسطة ${data.tenantSignerName}`
                              : `Signed & acknowledged by ${data.tenantSignerName}`}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {formatCairoDate(
                            data.tenantSignedAt.slice(0, 10),
                            displayLocale,
                          )}
                        </p>
                        {data.tenantSignoffComment ? (
                          <p className="text-xs text-foreground">
                            “{data.tenantSignoffComment}”
                          </p>
                        ) : null}
                        {data.tenantSignatureUrl ? (
                          <div className="w-60 overflow-hidden rounded-xl border border-emerald-500/30 bg-white p-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={data.tenantSignatureUrl}
                              alt={data.tenantSignerName ?? 'Signature'}
                              className="h-20 w-full object-contain"
                            />
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <form onSubmit={handleAcknowledge} className="space-y-4">
                        <div className="space-y-1.5">
                          <Label htmlFor="tenant-signer-name">
                            {isAr ? 'الاسم بالكامل' : 'Full Name'}
                          </Label>
                          <Input
                            id="tenant-signer-name"
                            value={signerName}
                            onChange={(e) => setSignerName(e.target.value)}
                            maxLength={120}
                            required
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor="tenant-signoff-comment">
                            {isAr
                              ? 'ملاحظات المستأجر (اختياري)'
                              : 'Tenant Notes (Optional)'}
                          </Label>
                          <Textarea
                            id="tenant-signoff-comment"
                            rows={2}
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder={
                              isAr
                                ? 'أي ملاحظة تود إضافتها قبل التوقيع...'
                                : 'Any note you would like to add before signing...'
                            }
                            maxLength={1000}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label>
                            {isAr
                              ? 'توقيعك بالإصبع أو الماوس'
                              : 'Draw your signature'}
                          </Label>
                          <SignaturePad
                            onChange={setSignatureDataUrl}
                            clearLabel={isAr ? 'مسح التوقيع' : 'Clear'}
                            placeholder={
                              isAr
                                ? 'وقّع هنا بالإصبع أو الماوس'
                                : 'Sign here with touch or mouse'
                            }
                            disabled={submitting}
                          />
                        </div>

                        <Button
                          type="submit"
                          className="w-full"
                          disabled={
                            submitting ||
                            signerName.trim().length < 2 ||
                            !signatureDataUrl
                          }
                        >
                          {submitting ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="size-4" />
                          )}
                          <span>
                            {isAr
                              ? 'أقرّ بمراجعة المحضر وتثبيت توقيعي'
                              : 'Confirm Review & Submit Signature'}
                          </span>
                        </Button>
                      </form>
                    )}
                  </CardContent>
                </Card>
              </>
            );
          })()
        )}
      </main>

      <InspectionPhotoLightbox
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
      />
    </div>
  );
}
