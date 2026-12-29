'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ContactInquiryTopic,
  ContactPortfolioSize,
  type CreateContactInquiryPayload,
  type CreateContactInquiryResponseDto,
  type SupportedLocale,
} from '@eirady/shared';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  HelpCircle,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useLocale } from 'next-intl';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  EIRADY_EASE,
  MotionReveal,
} from '@/components/motion/motion-primitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCurrentUser } from '@/features/auth/hooks';
import { ApiClientError, apiFetch } from '@/lib/api/client';
import { CONTACT_CONTENT } from '@/lib/content/contact-content';
import { cn } from '@/lib/utils';

const TOPIC_VALUES = Object.values(ContactInquiryTopic);
const PORTFOLIO_SIZE_VALUES = Object.values(ContactPortfolioSize);
const MAX_MESSAGE_LENGTH = 3000;

function isValidTopic(value: string | null): value is ContactInquiryTopic {
  if (!value) return false;
  return TOPIC_VALUES.includes(value as ContactInquiryTopic);
}

function buildContactSchema(locale: SupportedLocale) {
  const isAr = locale === 'ar';

  return z.object({
    fullName: z
      .string()
      .trim()
      .min(
        2,
        isAr
          ? 'يرجى إدخال اسمك الكامل (حرفين على الأقل).'
          : 'Please enter your full name (at least 2 characters).',
      )
      .max(
        120,
        isAr
          ? 'الاسم طويل جداً (الحد الأقصى 120 حرفاً).'
          : 'Name must be 120 characters or fewer.',
      ),
    email: z
      .string()
      .trim()
      .email(
        isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح.'
          : 'Please enter a valid email address.',
      )
      .max(
        255,
        isAr
          ? 'البريد الإلكتروني طويل جداً.'
          : 'Email address must be 255 characters or fewer.',
      ),
    phone: z
      .string()
      .trim()
      .max(
        30,
        isAr
          ? 'رقم الهاتف يجب ألا يتجاوز 30 رمزاً.'
          : 'Phone number must be 30 characters or fewer.',
      )
      .optional()
      .or(z.literal('')),
    topic: z.nativeEnum(ContactInquiryTopic),
    portfolioSize: z
      .union([z.nativeEnum(ContactPortfolioSize), z.literal('')])
      .optional(),
    subject: z
      .string()
      .trim()
      .min(
        3,
        isAr
          ? 'يرجى كتابة عنوان مختصر (3 أحرف على الأقل).'
          : 'Please enter a short subject (at least 3 characters).',
      )
      .max(
        160,
        isAr
          ? 'العنوان يجب ألا يتجاوز 160 حرفاً.'
          : 'Subject must be 160 characters or fewer.',
      ),
    message: z
      .string()
      .trim()
      .min(
        10,
        isAr
          ? 'يرجى كتابة تفاصيل كافية (10 أحرف على الأقل).'
          : 'Please share a bit more detail (at least 10 characters).',
      )
      .max(
        MAX_MESSAGE_LENGTH,
        isAr
          ? 'الرسالة يجب ألا تتجاوز 3000 حرف.'
          : 'Message must be 3,000 characters or fewer.',
      ),
    website: z.string().max(200).optional(),
  });
}

type ContactFormValues = z.infer<ReturnType<typeof buildContactSchema>>;

function normalizeSupportEmail(): { display: string; href: string } | null {
  const raw = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  if (!raw) return null;
  const display = raw.replace(/^mailto:/i, '');
  const href = raw.toLowerCase().startsWith('mailto:') ? raw : `mailto:${raw}`;
  return { display, href };
}

function normalizeSupportWhatsapp(): { href: string } | null {
  const raw = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) {
    return { href: raw };
  }
  const digits = raw.replace(/[^\d]/g, '');
  const normalized = /^01\d{9}$/.test(digits) ? `2${digits}` : digits;
  return { href: `https://wa.me/${normalized}` };
}

export interface ContactFormSectionProps {
  isAuthenticated: boolean;
}

export function ContactFormSection({
  isAuthenticated,
}: ContactFormSectionProps) {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const copy = CONTACT_CONTENT[locale];
  const searchParams = useSearchParams();
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;

  const initialTopicParam = searchParams.get('topic');
  const initialTopic = isValidTopic(initialTopicParam)
    ? initialTopicParam
    : ContactInquiryTopic.GENERAL;

  const schema = React.useMemo(() => buildContactSchema(locale), [locale]);

  const { data: currentUser } = useCurrentUser({ enabled: isAuthenticated });

  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [receipt, setReceipt] =
    React.useState<CreateContactInquiryResponseDto | null>(null);
  const [copiedReference, setCopiedReference] = React.useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(schema),
    shouldFocusError: true,
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      topic: initialTopic,
      portfolioSize: '',
      subject: '',
      message: '',
      website: '',
    },
  });

  // Pre-fill signed-in user's name and email without overwriting user edits.
  React.useEffect(() => {
    if (!currentUser) return;
    if (!getValues('fullName') && currentUser.fullName) {
      setValue('fullName', currentUser.fullName);
    }
    if (!getValues('email') && currentUser.email) {
      setValue('email', currentUser.email);
    }
  }, [currentUser, getValues, setValue]);

  const messageValue = useWatch({
    control,
    name: 'message',
    defaultValue: '',
  });
  const messageLength = messageValue.length;

  const supportEmail = normalizeSupportEmail();
  const supportWhatsapp = normalizeSupportWhatsapp();
  const hasDirectChannels = Boolean(supportEmail || supportWhatsapp);

  const onSubmit = async (values: ContactFormValues) => {
    setSubmitError(null);

    const payload: CreateContactInquiryPayload = {
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      phone: values.phone?.trim() || undefined,
      topic: values.topic,
      portfolioSize: values.portfolioSize || undefined,
      subject: values.subject.trim(),
      message: values.message.trim(),
      locale,
      website: values.website || undefined,
    };

    try {
      const response = await apiFetch<CreateContactInquiryResponseDto>(
        '/contact',
        {
          method: 'POST',
          body: payload,
          skipAuthRefresh: true,
        },
      );
      setReceipt(response);
      setCopiedReference(false);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.statusCode === 429) {
          setSubmitError(copy.rateLimitError);
        } else {
          setSubmitError(error.message || copy.genericError);
        }
      } else {
        setSubmitError(copy.genericError);
      }
    }
  };

  const handleCopyReference = async () => {
    if (!receipt?.referenceCode || typeof navigator === 'undefined') return;
    try {
      await navigator.clipboard.writeText(receipt.referenceCode);
      setCopiedReference(true);
      window.setTimeout(() => setCopiedReference(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  const handleSendAnother = () => {
    setReceipt(null);
    setSubmitError(null);
    reset({
      fullName: currentUser?.fullName ?? '',
      email: currentUser?.email ?? '',
      phone: '',
      topic: initialTopic,
      portfolioSize: '',
      subject: '',
      message: '',
      website: '',
    });
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Main Form or Confirmation Receipt */}
        <MotionReveal className="lg:col-span-7 xl:col-span-8">
          <AnimatePresence mode="wait" initial={false}>
            {receipt ? (
              <motion.div
                key="contact-receipt"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: EIRADY_EASE }}
                role="status"
                aria-live="polite"
                className="overflow-hidden rounded-2xl border border-emerald-500/35 bg-card p-6 shadow-sm sm:p-8"
              >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>

              <h2 className="mt-5 font-display text-2xl font-bold tracking-tight text-foreground">
                {copy.success.title}
              </h2>
              <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
                {copy.success.subtitle}
              </p>

              <div className="mt-6 rounded-xl border border-border bg-muted/40 p-4 sm:p-5">
                <p className="text-xs font-medium text-muted-foreground">
                  {copy.success.referenceLabel}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
                  <span
                    dir="ltr"
                    className="font-mono text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl"
                  >
                    {receipt.referenceCode}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyReference}
                    className="gap-1.5"
                    aria-label={
                      isArabic
                        ? `نسخ رقم المتابعة ${receipt.referenceCode}`
                        : `Copy reference ID ${receipt.referenceCode}`
                    }
                  >
                    {copiedReference ? (
                      <>
                        <Check
                          className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                        <span>{isArabic ? 'تم النسخ' : 'Copied'}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isArabic ? 'نسخ الرقم' : 'Copy ID'}</span>
                      </>
                    )}
                  </Button>
                </div>
                <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                  <Mail
                    className="h-3.5 w-3.5 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <span>{copy.success.emailCopyNote}</span>
                </p>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button
                  type="button"
                  onClick={handleSendAnother}
                  className="gap-2"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{copy.success.sendAnotherLabel}</span>
                </Button>
                <Button
                  render={<Link href="/faq" />}
                  nativeButton={false}
                  variant="outline"
                  className="gap-2"
                >
                  <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{copy.success.browseFaqLabel}</span>
                </Button>
              </div>
              </motion.div>
            ) : (
              <motion.div
                key="contact-form"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: EIRADY_EASE }}
                className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8"
              >
              <div className="border-b border-border/70 pb-5">
                <h2 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  {copy.formTitle}
                </h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {copy.formSubtitle}
                </p>
              </div>

              {submitError ? (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{submitError}</span>
                </div>
              ) : null}

              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="mt-6 space-y-5"
              >
                {/* Invisible anti-spam honeypot field */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -z-10 h-0 w-0 overflow-hidden opacity-0"
                >
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    {...register('website')}
                  />
                </div>

                {/* Row 1: Full Name + Email */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="contact-fullName">
                      {copy.fields.fullName}
                      <span className="ms-1 text-destructive" aria-hidden="true">
                        *
                      </span>
                    </Label>
                    <Input
                      id="contact-fullName"
                      type="text"
                      autoComplete="name"
                      placeholder={copy.fields.fullNamePlaceholder}
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={
                        errors.fullName ? 'contact-fullName-error' : undefined
                      }
                      {...register('fullName')}
                    />
                    {errors.fullName ? (
                      <p
                        id="contact-fullName-error"
                        className="text-xs text-destructive"
                      >
                        {errors.fullName.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="contact-email">
                      {copy.fields.email}
                      <span className="ms-1 text-destructive" aria-hidden="true">
                        *
                      </span>
                    </Label>
                    <Input
                      id="contact-email"
                      type="email"
                      dir="ltr"
                      autoComplete="email"
                      spellCheck={false}
                      placeholder={copy.fields.emailPlaceholder}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={
                        errors.email ? 'contact-email-error' : undefined
                      }
                      {...register('email')}
                    />
                    {errors.email ? (
                      <p
                        id="contact-email-error"
                        className="text-xs text-destructive"
                      >
                        {errors.email.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Row 2: Phone + Topic */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="contact-phone">{copy.fields.phone}</Label>
                      <span className="text-[11px] text-muted-foreground">
                        {copy.fields.optionalTag}
                      </span>
                    </div>
                    <Input
                      id="contact-phone"
                      type="tel"
                      dir="ltr"
                      autoComplete="tel"
                      placeholder={copy.fields.phonePlaceholder}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={
                        errors.phone ? 'contact-phone-error' : undefined
                      }
                      {...register('phone')}
                    />
                    {errors.phone ? (
                      <p
                        id="contact-phone-error"
                        className="text-xs text-destructive"
                      >
                        {errors.phone.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="contact-topic">
                      {copy.fields.topic}
                      <span className="ms-1 text-destructive" aria-hidden="true">
                        *
                      </span>
                    </Label>
                    <Controller
                      control={control}
                      name="topic"
                      render={({ field }) => (
                        <Select
                          items={copy.topics}
                          value={field.value}
                          onValueChange={(value) => {
                            if (value) {
                              field.onChange(value);
                            }
                          }}
                        >
                          <SelectTrigger
                            id="contact-topic"
                            aria-invalid={Boolean(errors.topic)}
                          >
                            <SelectValue
                              placeholder={copy.fields.topicPlaceholder}
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {TOPIC_VALUES.map((topicKey) => (
                              <SelectItem key={topicKey} value={topicKey}>
                                {copy.topics[topicKey]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.topic ? (
                      <p className="text-xs text-destructive">
                        {errors.topic.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Row 3: Portfolio Size + Subject */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="contact-portfolioSize">
                        {copy.fields.portfolioSize}
                      </Label>
                      <span className="text-[11px] text-muted-foreground">
                        {copy.fields.optionalTag}
                      </span>
                    </div>
                    <Controller
                      control={control}
                      name="portfolioSize"
                      render={({ field }) => (
                        <Select
                          items={copy.portfolioSizes}
                          value={field.value || null}
                          onValueChange={(value) => field.onChange(value ?? '')}
                        >
                          <SelectTrigger id="contact-portfolioSize">
                            <SelectValue
                              placeholder={copy.fields.portfolioSizePlaceholder}
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {PORTFOLIO_SIZE_VALUES.map((sizeKey) => (
                              <SelectItem key={sizeKey} value={sizeKey}>
                                {copy.portfolioSizes[sizeKey]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="contact-subject">
                      {copy.fields.subject}
                      <span className="ms-1 text-destructive" aria-hidden="true">
                        *
                      </span>
                    </Label>
                    <Input
                      id="contact-subject"
                      type="text"
                      placeholder={copy.fields.subjectPlaceholder}
                      aria-invalid={Boolean(errors.subject)}
                      aria-describedby={
                        errors.subject ? 'contact-subject-error' : undefined
                      }
                      {...register('subject')}
                    />
                    {errors.subject ? (
                      <p
                        id="contact-subject-error"
                        className="text-xs text-destructive"
                      >
                        {errors.subject.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Message */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="contact-message">
                      {copy.fields.message}
                      <span className="ms-1 text-destructive" aria-hidden="true">
                        *
                      </span>
                    </Label>
                    <span
                      dir="ltr"
                      className={cn(
                        'font-mono text-[11px] tabular-nums',
                        messageLength > MAX_MESSAGE_LENGTH
                          ? 'font-semibold text-destructive'
                          : 'text-muted-foreground',
                      )}
                    >
                      {messageLength.toLocaleString()} /{' '}
                      {MAX_MESSAGE_LENGTH.toLocaleString()}
                    </span>
                  </div>
                  <Textarea
                    id="contact-message"
                    rows={5}
                    placeholder={copy.fields.messagePlaceholder}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={
                      errors.message ? 'contact-message-error' : undefined
                    }
                    className="min-h-[140px] resize-y"
                    {...register('message')}
                  />
                  {errors.message ? (
                    <p
                      id="contact-message-error"
                      className="text-xs text-destructive"
                    >
                      {errors.message.message}
                    </p>
                  ) : null}
                </div>

                {/* Submit footer */}
                <div className="flex flex-col gap-4 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-center gap-2 text-xs leading-relaxed text-muted-foreground">
                    <ShieldCheck
                      className="h-4 w-4 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    <span>{copy.privacyNote}</span>
                  </p>

                  <Button
                    type="submit"
                    size="lg"
                    disabled={isSubmitting}
                    className="h-11 w-full shrink-0 gap-2 px-6 sm:w-auto"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>{copy.submittingLabel}</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" aria-hidden="true" />
                        <span>{copy.submitLabel}</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
              </motion.div>
            )}
          </AnimatePresence>
        </MotionReveal>

        {/* Right / End Sidebar */}
        <MotionReveal
          delay={0.1}
          className="space-y-5 lg:col-span-5 xl:col-span-4"
        >
        <aside className="space-y-5">
          {/* Response SLA Card (Nile Spruce brand anchor) */}
          <div className="rounded-2xl border border-emerald-400/20 bg-[#0F2D27] p-6 text-white shadow-sm">
            <div className="flex items-center gap-2.5 text-emerald-300">
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold">
                {copy.sidebar.responseTitle}
              </span>
            </div>
            <p className="mt-2.5 font-display text-2xl font-bold tracking-tight text-white">
              {copy.sidebar.responseValue}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-emerald-100/80">
              {copy.sidebar.responseDetail}
            </p>
          </div>

          {/* Direct Channels Card (rendered only when env vars are configured) */}
          {hasDirectChannels ? (
            <div className="rounded-2xl border border-border bg-card p-6">
              <h2 className="text-sm font-semibold text-foreground">
                {copy.sidebar.channelsTitle}
              </h2>
              <div className="mt-4 space-y-3">
                {supportEmail ? (
                  <a
                    href={supportEmail.href}
                    className="flex items-center gap-3 rounded-xl border border-border/80 bg-muted/35 p-3.5 transition-colors hover:border-brand/40 hover:bg-muted/60"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                      <Mail className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground">
                        {copy.sidebar.emailChannelLabel}
                      </p>
                      <p
                        dir="ltr"
                        className="truncate font-mono text-xs font-medium text-foreground"
                      >
                        {supportEmail.display}
                      </p>
                    </div>
                  </a>
                ) : null}

                {supportWhatsapp ? (
                  <a
                    href={supportWhatsapp.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 rounded-xl border border-border/80 bg-muted/35 p-3.5 transition-colors hover:border-brand/40 hover:bg-muted/60"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground">
                        {copy.sidebar.whatsappChannelLabel}
                      </p>
                      <p className="text-xs font-semibold text-foreground">
                        {copy.sidebar.whatsappCta}
                      </p>
                    </div>
                    <DirectionalArrow
                      className="h-4 w-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Self-service quick resources */}
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="text-sm font-semibold text-foreground">
              {copy.sidebar.selfServiceTitle}
            </h2>
            <div className="mt-4 space-y-2.5">
              <Link
                href="/faq"
                className="group flex items-start gap-3 rounded-xl border border-border/70 p-3.5 transition-colors hover:border-brand/40 hover:bg-muted/40"
              >
                <HelpCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground group-hover:text-brand">
                    {copy.sidebar.faqLinkTitle}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {copy.sidebar.faqLinkDesc}
                  </p>
                </div>
                <DirectionalArrow
                  className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>

              <Link
                href="/guide"
                className="group flex items-start gap-3 rounded-xl border border-border/70 p-3.5 transition-colors hover:border-brand/40 hover:bg-muted/40"
              >
                <BookOpen
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground group-hover:text-brand">
                    {copy.sidebar.guideLinkTitle}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {copy.sidebar.guideLinkDesc}
                  </p>
                </div>
                <DirectionalArrow
                  className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>

              <Link
                href="/pricing"
                className="group flex items-start gap-3 rounded-xl border border-border/70 p-3.5 transition-colors hover:border-brand/40 hover:bg-muted/40"
              >
                <Tag
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground group-hover:text-brand">
                    {copy.sidebar.pricingLinkTitle}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {copy.sidebar.pricingLinkDesc}
                  </p>
                </div>
                <DirectionalArrow
                  className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </aside>
        </MotionReveal>
      </div>
    </section>
  );
}
