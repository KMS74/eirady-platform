"use client";

import * as React from "react";
import type { SupportedLocale } from "@pms/shared";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Eye,
  Lock,
  Maximize2,
  Moon,
  Sun,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import Image from "next/image";
import Link from "next/link";
import {
  AmbientParallaxOrb,
  EIRADY_EASE,
  EIRADY_SPRING,
  MotionReveal,
} from "@/components/motion/motion-primitives";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type HotspotId = "all" | "cashflow" | "kpis" | "charts";
type PreviewTheme = "light" | "dark";

interface HotspotItem {
  id: HotspotId;
  label: string;
  caption: string;
  /** Percentage box relative to the 1440x900 screenshot for LTR (mirrored automatically in RTL). */
  box?: { top: string; height: string; left: string; width: string };
}

interface ShowcaseCopy {
  kicker: string;
  title: string;
  subtitle: string;
  lightLabel: string;
  darkLabel: string;
  expandLabel: string;
  modalTitle: string;
  modalDescription: string;
  imageAlt: string;
  ctaGuest: string;
  ctaAuth: string;
  hotspots: readonly [HotspotItem, HotspotItem, HotspotItem, HotspotItem];
}

const COPY: Record<SupportedLocale, ShowcaseCopy> = {
  ar: {
    kicker: "نظرة من داخل المنصة",
    title: "لوحة تحكم مالية مصمّمة لوضوح مالك العقار من أول نظرة",
    subtitle:
      "تابع صافي التدفق النقدي، نسبة التحصيل والإشغال، والمتأخرات عبر جميع عقاراتك في شاشة واحدة منظّمة تدعم الوضع الفاتح والداكن.",
    lightLabel: "فاتح",
    darkLabel: "داكن",
    expandLabel: "عرض بالحجم الكامل",
    modalTitle: "معاينة لوحة التحكم المالية في إيرادي",
    modalDescription:
      "لقطة حقيقية من داخل حساب مالك العقار تعرض التدفق النقدي، نسب التحصيل والإشغال، والرسوم البيانية الشهرية.",
    imageAlt:
      "لقطة حقيقية للوحة التحكم المالية في منصة إيرادي تعرض صافي التدفق النقدي ونسبة التحصيل والإشغال والرسوم البيانية الشهرية",
    ctaGuest: "جرّب لوحة التحكم مجاناً",
    ctaAuth: "افتح لوحة التحكم الآن",
    hotspots: [
      {
        id: "all",
        label: "نظرة شاملة",
        caption:
          "واجهة موحّدة تربط القائمة الجانبية، أزرار التسجيل السريع، مؤشرات الأداء، والرسوم البيانية الشهرية في شاشة واحدة.",
      },
      {
        id: "cashflow",
        label: "صافي التدفق والإشغال",
        caption:
          "بطاقة ملخص فوري تعرض صافي التدفق النقدي، نسبة التحصيل الفعلية، ونسبة إشغال الوحدات مع مقارنة الإيجار المتوقع والمصروفات.",
        box: { top: "30%", height: "23.5%", left: "3%", width: "77.5%" },
      },
      {
        id: "kpis",
        label: "الإيجار والمتأخرات",
        caption:
          "أربع بطاقات مالية واضحة تفصل بين الإيجار المتوقع، المحصّل فعلياً، المستحق غير المحصّل، والمتأخرات المستوجبة للمتابعة.",
        box: { top: "55.5%", height: "16.5%", left: "3%", width: "77.5%" },
      },
      {
        id: "charts",
        label: "الرسوم المالية الشهرية",
        caption:
          "رسوم بيانية تفاعلية تقارن الإيجار المحصّل بالمصروفات شهرياً وتوضح اتجاه صافي التدفق النقدي لمحفظتك.",
        box: { top: "74%", height: "24.5%", left: "3%", width: "77.5%" },
      },
    ],
  },
  en: {
    kicker: "Inside the Workspace",
    title: "A financial dashboard built for instant landlord clarity",
    subtitle:
      "Track net cash flow, rent collection, occupancy rate, and overdue balances across every property in one calm, bilingual workspace.",
    lightLabel: "Light",
    darkLabel: "Dark",
    expandLabel: "View fullscreen",
    modalTitle: "Eirady Financial Dashboard Preview",
    modalDescription:
      "Live view of the property owner dashboard showing real-time net cash flow, collection and occupancy metrics, and monthly financial charts.",
    imageAlt:
      "Real screenshot of the Eirady property owner financial dashboard showing net cash flow, collection rate, occupancy rate, and monthly charts",
    ctaGuest: "Try the Dashboard Free",
    ctaAuth: "Open Your Dashboard",
    hotspots: [
      {
        id: "all",
        label: "Full Overview",
        caption:
          "One unified screen connecting your portfolio sidebar, quick-record actions, real-time KPIs, and monthly cash-flow charts.",
      },
      {
        id: "cashflow",
        label: "Net Cash Flow & Occupancy",
        caption:
          "Instant executive summary showing real net cash flow, collection percentage, and live occupied vs. vacant unit ratios.",
        box: { top: "30%", height: "23.5%", left: "19.5%", width: "77.5%" },
      },
      {
        id: "kpis",
        label: "Rent & Arrears Breakdown",
        caption:
          "Four clear ledger cards separating Expected Rent, Collected Rent, Outstanding balances, and Overdue rent needing follow-up.",
        box: { top: "55.5%", height: "16.5%", left: "19.5%", width: "77.5%" },
      },
      {
        id: "charts",
        label: "Monthly Financial Charts",
        caption:
          "Interactive charts comparing monthly collected rent against posted expenses alongside your net cash-flow trend.",
        box: { top: "74%", height: "24.5%", left: "19.5%", width: "77.5%" },
      },
    ],
  },
};

const HOTSPOT_ICONS: Record<
  HotspotId,
  React.ComponentType<{ className?: string }>
> = {
  all: Eye,
  cashflow: TrendingUp,
  kpis: Wallet,
  charts: BarChart3,
};

export interface DashboardShowcaseSectionProps {
  isAuthenticated: boolean;
}

export function DashboardShowcaseSection({
  isAuthenticated,
}: DashboardShowcaseSectionProps) {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === "ar";
  const copy = COPY[locale];
  const { resolvedTheme } = useTheme();
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;

  const [manualTheme, setManualTheme] = React.useState<PreviewTheme | null>(
    null,
  );
  const [activeHotspot, setActiveHotspot] = React.useState<HotspotId>("all");
  const [lightboxOpen, setLightboxOpen] = React.useState(false);

  const previewTheme: PreviewTheme =
    manualTheme ?? (resolvedTheme === "dark" ? "dark" : "light");

  const imageSrc = `/brand/dashboard-preview-${locale}-${previewTheme}.png`;
  const currentHotspot =
    copy.hotspots.find((h) => h.id === activeHotspot) ?? copy.hotspots[0]!;

  // 3D scroll-linked perspective flatten effect
  const frameRef = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "center center"],
  });

  const rawRotateX = useTransform(scrollYProgress, [0, 1], [7.5, 0]);
  const rawScale = useTransform(scrollYProgress, [0, 1], [0.96, 1]);
  const rawY = useTransform(scrollYProgress, [0, 1], [24, 0]);

  const rotateX = useSpring(rawRotateX, { stiffness: 160, damping: 28 });
  const scale = useSpring(rawScale, { stiffness: 160, damping: 28 });
  const y = useSpring(rawY, { stiffness: 160, damping: 28 });

  return (
    <section
      id="dashboard-preview"
      className="relative scroll-mt-20 overflow-hidden border-b border-border/80 bg-card/30 py-16 sm:py-22"
    >
      {/* Ambient scroll-parallax glow behind the framed dashboard */}
      <AmbientParallaxOrb
        offset={45}
        className="inset-s-1/2 top-24 h-80 w-136 -translate-x-1/2 bg-emerald-400/14 dark:bg-emerald-500/16 rtl:translate-x-1/2"
      />

      <div className="relative mx-auto max-w-6xl space-y-8 px-4 sm:space-y-10 sm:px-6 lg:px-8">
        {/* Executive Section Heading */}
        <MotionReveal className="mx-auto max-w-2xl space-y-3 text-center">
          <p className="text-xs font-semibold text-brand">{copy.kicker}</p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-[2.15rem]">
            {copy.title}
          </h2>
          <p className="mx-auto max-w-[58ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
            {copy.subtitle}
          </p>
        </MotionReveal>

        {/* 3D Scroll-Animated Architectural Browser Frame */}
        <div
          ref={frameRef}
          style={{ perspective: 1300 }}
          className="relative mx-auto max-w-5xl"
        >
          <motion.div
            style={{
              rotateX,
              scale,
              y,
              transformStyle: "preserve-3d",
            }}
            className="will-change-transform print:transform-none!"
          >
            {/* Outer Architectural Glass/Obsidian Bezel */}
            <div className="overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#0B1614] p-1.5 shadow-[0_30px_80px_-24px_rgba(6,24,20,0.55)] ring-1 ring-white/6 sm:rounded-[26px] sm:p-2.5 dark:shadow-[0_34px_90px_-22px_rgba(0,0,0,0.8)]">
              {/* Browser Window Chrome Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 pb-2.5 pt-1 sm:px-3.5 sm:pb-3">
                {/* Window Dots */}
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                </div>

                {/* Centered URL Pill */}
                <div
                  dir="ltr"
                  className="hidden items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1 font-mono text-[11px] text-emerald-100/80 sm:inline-flex"
                >
                  <Lock
                    className="h-3 w-3 text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>app.eirady.com/dashboard</span>
                </div>

                {/* Right Controls: Light/Dark Preview Toggle + Fullscreen */}
                <div className="flex items-center gap-1.5">
                  <div
                    role="group"
                    aria-label="Dashboard preview theme"
                    className="inline-flex items-center rounded-lg border border-white/10 bg-white/5 p-0.5"
                  >
                    <button
                      type="button"
                      aria-pressed={previewTheme === "light"}
                      onClick={() => setManualTheme("light")}
                      className={cn(
                        "relative inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors",
                        previewTheme === "light"
                          ? "text-[#062019]"
                          : "text-emerald-100/70 hover:text-white",
                      )}
                    >
                      {previewTheme === "light" ? (
                        <motion.span
                          layoutId="dashboard-theme-pill"
                          transition={EIRADY_SPRING}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-md bg-emerald-400"
                        />
                      ) : null}
                      <Sun
                        className="relative z-10 h-3 w-3"
                        aria-hidden="true"
                      />
                      <span className="relative z-10">{copy.lightLabel}</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={previewTheme === "dark"}
                      onClick={() => setManualTheme("dark")}
                      className={cn(
                        "relative inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors",
                        previewTheme === "dark"
                          ? "text-[#062019]"
                          : "text-emerald-100/70 hover:text-white",
                      )}
                    >
                      {previewTheme === "dark" ? (
                        <motion.span
                          layoutId="dashboard-theme-pill"
                          transition={EIRADY_SPRING}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-md bg-emerald-400"
                        />
                      ) : null}
                      <Moon
                        className="relative z-10 h-3 w-3"
                        aria-hidden="true"
                      />
                      <span className="relative z-10">{copy.darkLabel}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label={copy.expandLabel}
                    title={copy.expandLabel}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-emerald-100/75 transition-colors hover:border-emerald-400/40 hover:bg-white/10 hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Screenshot Viewport */}
              <div
                role="button"
                tabIndex={0}
                aria-label={copy.expandLabel}
                onClick={() => setLightboxOpen(true)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setLightboxOpen(true);
                  }
                }}
                className="group/shot relative aspect-16/10 w-full cursor-zoom-in overflow-hidden rounded-xl border border-white/10 bg-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-emerald-400 sm:rounded-2xl"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={imageSrc}
                    initial={{ opacity: 0.25 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0.25 }}
                    transition={{ duration: 0.25, ease: EIRADY_EASE }}
                    className="relative h-full w-full"
                  >
                    <Image
                      src={imageSrc}
                      alt={copy.imageAlt}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 92vw, 1024px"
                      className="object-cover object-top"
                      priority={false}
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Subtle Interactive Region Highlight Box */}
                <AnimatePresence>
                  {currentHotspot.box ? (
                    <motion.div
                      key={currentHotspot.id}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.28, ease: EIRADY_EASE }}
                      aria-hidden="true"
                      style={{
                        top: currentHotspot.box.top,
                        height: currentHotspot.box.height,
                        left: currentHotspot.box.left,
                        width: currentHotspot.box.width,
                      }}
                      className="pointer-events-none absolute rounded-xl border-2 border-emerald-400 bg-emerald-400/[0.07] shadow-[0_0_0_9999px_rgba(6,18,15,0.42),0_0_24px_rgba(52,211,153,0.45)]"
                    />
                  ) : null}
                </AnimatePresence>

                {/* Subtle Hover Fullscreen Hint */}
                <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center opacity-0 transition-opacity duration-200 group-hover/shot:opacity-100">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0A1815]/85 px-3 py-1 text-xs font-semibold text-white shadow-lg backdrop-blur-md">
                    <Maximize2 className="h-3 w-3 text-emerald-400" />
                    <span>{copy.expandLabel}</span>
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Interactive Hotspot Selector & Explanation Strip */}
        <MotionReveal delay={0.1} className="mx-auto max-w-4xl space-y-4">
          <div
            role="tablist"
            aria-label={copy.kicker}
            className="flex flex-wrap items-center justify-center gap-2"
          >
            {copy.hotspots.map((item) => {
              const Icon = HOTSPOT_ICONS[item.id];
              const isActive = activeHotspot === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveHotspot(item.id)}
                  className={cn(
                    "relative inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:text-sm",
                    isActive
                      ? "border-transparent text-brand-foreground"
                      : "border-border/80 bg-card text-muted-foreground hover:border-brand/35 hover:text-foreground",
                  )}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="dashboard-hotspot-pill"
                      transition={EIRADY_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-brand shadow-xs"
                    />
                  ) : null}
                  <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-border/80 bg-card/85 px-5 py-4 sm:flex-row sm:px-6">
            <div className="min-h-10 flex-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={currentHotspot.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: EIRADY_EASE }}
                  className="text-center text-xs leading-relaxed text-muted-foreground sm:text-start sm:text-sm"
                >
                  {currentHotspot.caption}
                </motion.p>
              </AnimatePresence>
            </div>

            <Button
              render={
                <Link href={isAuthenticated ? "/dashboard" : "/register"} />
              }
              nativeButton={false}
              size="sm"
              className="shrink-0 gap-1.5"
            >
              <span>{isAuthenticated ? copy.ctaAuth : copy.ctaGuest}</span>
              <DirectionalArrow className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </MotionReveal>
      </div>

      {/* Fullscreen Lightbox Inspection Dialog */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-6xl p-4 sm:p-6">
          <DialogHeader className="pb-2">
            <DialogTitle className="font-display text-base sm:text-lg">
              {copy.modalTitle}
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              {copy.modalDescription}
            </DialogDescription>
          </DialogHeader>
          <div className="relative aspect-16/10 w-full overflow-hidden rounded-xl border border-border bg-muted">
            <Image
              src={imageSrc}
              alt={copy.imageAlt}
              fill
              unoptimized
              sizes="95vw"
              className="object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
