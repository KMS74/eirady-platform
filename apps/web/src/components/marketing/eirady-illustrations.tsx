'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

export type HeroIllustrationStage = 'lease' | 'payment' | 'cashflow';

export interface HeroEcosystemIllustrationProps {
  activeStage: HeroIllustrationStage;
  locale: SupportedLocale;
  className?: string;
}

/**
 * Signature architectural SVG illustrating the Eirady ecosystem at a glance:
 * Building & Leases -> Eirady Ledger Core -> Automated Rent, Isolated Vault & Net Profit.
 */
export function HeroEcosystemIllustration({
  activeStage,
  locale,
  className,
}: HeroEcosystemIllustrationProps) {
  const isAr = locale === 'ar';

  const labels = isAr
    ? {
        building: 'العقارات والوحدات',
        unitsTag: '12 وحدة • 3 أدوار',
        core: 'إيرادي',
        coreSub: 'المحرك المالي',
        rentTitle: 'جدول الإيجار + السداد',
        rentValue: '\u206620,000\u2069 ج.م',
        rentBadge: 'متأخر + حالي',
        vaultTitle: 'خزنة التأمين المنفصلة',
        vaultValue: '\u206612,000\u2069 ج.م',
        vaultBadge: 'معزول تماماً',
        profitTitle: 'صافي الربح الفعلي',
        profitValue: '\u2066+18,550\u2069 ج.م',
        profitBadge: 'بعد المصروفات',
      }
    : {
        building: 'Properties & Units',
        unitsTag: '12 units • 3 floors',
        core: 'Eirady',
        coreSub: 'Ledger Core',
        rentTitle: 'Rent Schedule & Split',
        rentValue: '20,000 EGP',
        rentBadge: 'Arrears + Current',
        vaultTitle: 'Isolated Deposit Vault',
        vaultValue: '12,000 EGP',
        vaultBadge: 'Kept Separate',
        profitTitle: 'Real Net Profit',
        profitValue: '+18,550 EGP',
        profitBadge: 'After Expenses',
      };

  const isLease = activeStage === 'lease';
  const isPayment = activeStage === 'payment';
  const isCashflow = activeStage === 'cashflow';

  return (
    <svg
      direction="ltr"
      style={{ direction: 'ltr' }}
      viewBox="0 0 640 420"
      fill="none"
      role="img"
      aria-label={
        isAr
          ? 'رسم توضيحي لكيفية ربط نظام إيرادي بين العقارات والوحدات، جدول الإيجار، خزنة التأمين المنفصلة، وصافي الربح'
          : 'Architectural illustration showing how Eirady connects properties and leases to automatic rent schedules, an isolated deposit vault, and real net profit'
      }
      className={cn('h-auto w-full select-none', className)}
    >
      <defs>
        <linearGradient id="eirady-hero-bg" x1="0" y1="0" x2="640" y2="420" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F2D27" />
          <stop offset="100%" stopColor="#081915" />
        </linearGradient>
        <radialGradient id="eirady-core-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#22C58E" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#22C58E" stopOpacity="0" />
        </radialGradient>
        <pattern id="eirady-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#A7F3D0" fillOpacity="0.11" />
        </pattern>
      </defs>

      {/* Canvas backdrop */}
      <rect width="640" height="420" rx="22" fill="url(#eirady-hero-bg)" />
      <rect width="640" height="420" rx="22" fill="url(#eirady-dot-grid)" />
      <rect
        x="0.75"
        y="0.75"
        width="638.5"
        height="418.5"
        rx="21.25"
        stroke="#34D399"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />

      {/* Ambient center radial glow */}
      <motion.circle
        cx="305"
        cy="210"
        r="120"
        fill="url(#eirady-core-glow)"
        animate={{ scale: [1, 1.09, 1], opacity: [0.85, 1, 0.85] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      />

      {/* ===== CONNECTING FLOW PATHS ===== */}
      {/* Building -> Center Hub */}
      <motion.path
        d="M 190 210 C 222 210, 232 210, 256 210"
        stroke="#34D399"
        strokeDasharray="6 5"
        animate={{
          strokeOpacity: isLease ? 0.95 : 0.35,
          strokeWidth: isLease ? 3 : 2,
          strokeDashoffset: isLease ? [0, -22] : 0,
        }}
        transition={{
          strokeDashoffset: isLease
            ? { duration: 1.15, repeat: Infinity, ease: 'linear' }
            : { duration: 0.3 },
          strokeOpacity: { duration: 0.3 },
          strokeWidth: { duration: 0.3 },
        }}
      />
      <motion.circle
        cx="224"
        cy="210"
        fill="#34D399"
        animate={{
          r: isLease ? [4.5, 6.2, 4.5] : 3.5,
          fillOpacity: isLease ? [0.85, 1, 0.85] : 0.45,
        }}
        transition={{
          duration: 1.6,
          repeat: isLease ? Infinity : 0,
          ease: 'easeInOut',
        }}
      />

      {/* Center Hub -> Top Output (Rent & FIFO) */}
      <motion.path
        d="M 354 196 C 392 196, 396 92, 434 92"
        stroke="#34D399"
        strokeDasharray="6 5"
        animate={{
          strokeOpacity: isPayment ? 0.95 : 0.32,
          strokeWidth: isPayment ? 3 : 2,
          strokeDashoffset: isPayment ? [0, -22] : 0,
        }}
        transition={{
          strokeDashoffset: isPayment
            ? { duration: 1.15, repeat: Infinity, ease: 'linear' }
            : { duration: 0.3 },
          strokeOpacity: { duration: 0.3 },
          strokeWidth: { duration: 0.3 },
        }}
      />
      <motion.circle
        cx="396"
        cy="140"
        fill="#34D399"
        animate={{
          r: isPayment ? [4.5, 6.2, 4.5] : 3.5,
          fillOpacity: isPayment ? [0.85, 1, 0.85] : 0.45,
        }}
        transition={{
          duration: 1.6,
          repeat: isPayment ? Infinity : 0,
          ease: 'easeInOut',
        }}
      />

      {/* Center Hub -> Middle Output (Isolated Deposit Vault - Amber) */}
      <motion.path
        d="M 354 210 L 434 210"
        stroke="#F59E0B"
        strokeDasharray="4 4"
        animate={{
          strokeOpacity: isPayment ? 0.92 : 0.42,
          strokeWidth: isPayment ? 2.75 : 2,
          strokeDashoffset: isPayment ? [0, -16] : 0,
        }}
        transition={{
          strokeDashoffset: isPayment
            ? { duration: 1.25, repeat: Infinity, ease: 'linear' }
            : { duration: 0.3 },
          strokeOpacity: { duration: 0.3 },
          strokeWidth: { duration: 0.3 },
        }}
      />
      <motion.circle
        cx="394"
        cy="210"
        fill="#FBBF24"
        animate={{
          r: isPayment ? [4.2, 5.8, 4.2] : 3.5,
          fillOpacity: isPayment ? [0.85, 1, 0.85] : 0.55,
        }}
        transition={{
          duration: 1.6,
          repeat: isPayment ? Infinity : 0,
          ease: 'easeInOut',
        }}
      />

      {/* Center Hub -> Bottom Output (Net Profit & Receipt) */}
      <motion.path
        d="M 354 224 C 392 224, 396 328, 434 328"
        stroke="#34D399"
        strokeDasharray="6 5"
        animate={{
          strokeOpacity: isCashflow ? 0.95 : 0.32,
          strokeWidth: isCashflow ? 3 : 2,
          strokeDashoffset: isCashflow ? [0, -22] : 0,
        }}
        transition={{
          strokeDashoffset: isCashflow
            ? { duration: 1.15, repeat: Infinity, ease: 'linear' }
            : { duration: 0.3 },
          strokeOpacity: { duration: 0.3 },
          strokeWidth: { duration: 0.3 },
        }}
      />
      <motion.circle
        cx="396"
        cy="280"
        fill="#34D399"
        animate={{
          r: isCashflow ? [4.5, 6.2, 4.5] : 3.5,
          fillOpacity: isCashflow ? [0.85, 1, 0.85] : 0.45,
        }}
        transition={{
          duration: 1.6,
          repeat: isCashflow ? Infinity : 0,
          ease: 'easeInOut',
        }}
      />

      {/* ===== LEFT NODE: ARCHITECTURAL BUILDING & LEASE CARD ===== */}
      <g
        transform="translate(28, 86)"
        opacity={isLease ? 1 : 0.78}
        className="transition-opacity duration-300"
      >
        <rect
          width="162"
          height="248"
          rx="16"
          fill="#0B221D"
          stroke={isLease ? '#34D399' : '#FFFFFF'}
          strokeOpacity={isLease ? 0.75 : 0.14}
          strokeWidth={isLease ? 2 : 1.25}
        />

        {/* Gabled Building Illustration */}
        <g transform="translate(26, 22)">
          {/* Roofline echoing Eirady logo */}
          <path
            d="M 4 36 L 55 6 L 106 36"
            stroke="#F4F7F6"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Building shell */}
          <rect
            x="14"
            y="36"
            width="82"
            height="104"
            rx="6"
            fill="#123830"
            stroke="#34D399"
            strokeOpacity="0.4"
            strokeWidth="1.5"
          />

          {/* Floor 3 units (2 occupied emerald) */}
          <rect x="24" y="48" width="24" height="18" rx="3" fill="#10B981" />
          <rect x="62" y="48" width="24" height="18" rx="3" fill="#10B981" />

          {/* Floor 2 units (1 occupied, 1 partial amber) */}
          <rect x="24" y="74" width="24" height="18" rx="3" fill="#10B981" />
          <rect
            x="62"
            y="74"
            width="24"
            height="18"
            rx="3"
            fill="#F59E0B"
            fillOpacity="0.88"
          />

          {/* Floor 1 units (1 occupied, 1 vacant outline) */}
          <rect x="24" y="100" width="24" height="18" rx="3" fill="#10B981" />
          <rect
            x="62"
            y="100"
            width="24"
            height="18"
            rx="3"
            fill="#0A1F1A"
            stroke="#94A3B8"
            strokeOpacity="0.45"
            strokeWidth="1.25"
            strokeDasharray="3 2"
          />

          {/* Arched Doorway */}
          <path
            d="M 47 140 V 127 C 47 123 50.5 120 55 120 C 59.5 120 63 123 63 127 V 140 Z"
            fill="#081915"
            stroke="#34D399"
            strokeWidth="1.25"
          />

          {/* Floating mini lease document badge */}
          <g transform="translate(74, 114)">
            <rect
              width="34"
              height="38"
              rx="7"
              fill="#F6F8F7"
              stroke="#10B981"
              strokeWidth="1.5"
            />
            <line x1="8" y1="12" x2="26" y2="12" stroke="#0F2D27" strokeWidth="2" strokeLinecap="round" />
            <line x1="8" y1="19" x2="22" y2="19" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
            <path
              d="M 10 28 L 14 31 L 24 23"
              stroke="#0D7A5A"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Caption inside building card */}
        <text
          x="81"
          y="198"
          textAnchor="middle"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          fill="#FFFFFF"
          fontSize="13"
          fontWeight="700"
          className="font-display"
        >
          {labels.building}
        </text>
        <rect x="19" y="210" width="124" height="22" rx="11" fill="#10B981" fillOpacity="0.16" />
        <text
          x="81"
          y="225"
          textAnchor="middle"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          fill="#6EE7B7"
          fontSize="10.5"
          fontWeight="600"
        >
          {labels.unitsTag}
        </text>
      </g>

      {/* ===== CENTER HUB: EIRADY SMART LEDGER CORE ===== */}
      <g transform="translate(256, 152)">
        {/* Outer architectural ring */}
        <circle
          cx="49"
          cy="58"
          r="54"
          fill="#0B221D"
          stroke="#34D399"
          strokeOpacity="0.5"
          strokeWidth="1.5"
        />
        <motion.circle
          cx="49"
          cy="58"
          r="46"
          fill="#10342C"
          stroke="#34D399"
          strokeOpacity="0.34"
          strokeWidth="1.25"
          strokeDasharray="4 4"
          animate={{ strokeDashoffset: [0, -64] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
        />

        {/* Eirady Refined Emblem Bars + Roof */}
        <g transform="translate(23, 24)">
          <path
            d="M 4 21.5 L 26 8.5 L 48 21.5"
            stroke="#F4F7F6"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <motion.rect
            x="8"
            y="35"
            width="9.5"
            height="14"
            rx="2.5"
            fill="#10B981"
            animate={{ scaleY: [1, 0.82, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformBox: 'fill-box', transformOrigin: 'bottom center' }}
          />
          <motion.rect
            x="21.25"
            y="29.5"
            width="9.5"
            height="19.5"
            rx="2.5"
            fill="#34D399"
            animate={{ scaleY: [1, 1.1, 0.9, 1] }}
            transition={{
              duration: 2.8,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 0.25,
            }}
            style={{ transformBox: 'fill-box', transformOrigin: 'bottom center' }}
          />
          <motion.rect
            x="34.5"
            y="23.5"
            width="9.5"
            height="25.5"
            rx="2.5"
            fill="#6EE7B7"
            animate={{ scaleY: [1, 0.86, 1.06, 1] }}
            transition={{
              duration: 2.6,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 0.5,
            }}
            style={{ transformBox: 'fill-box', transformOrigin: 'bottom center' }}
          />
        </g>

        <text
          x="49"
          y="91"
          textAnchor="middle"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          fill="#FFFFFF"
          fontSize="11.5"
          fontWeight="700"
          className="font-display"
        >
          {labels.core}
        </text>
        <text
          x="49"
          y="131"
          textAnchor="middle"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          fill="#A7F3D0"
          fillOpacity="0.78"
          fontSize="10"
          fontWeight="600"
        >
          {labels.coreSub}
        </text>
      </g>

      {/* ===== RIGHT TOP CARD: AUTOMATIC RENT SCHEDULE & SPLIT ===== */}
      <g
        transform="translate(434, 40)"
        opacity={isPayment ? 1 : 0.78}
        className="transition-opacity duration-300"
      >
        <rect
          width="178"
          height="102"
          rx="14"
          fill="#0B221D"
          stroke={isPayment ? '#34D399' : '#FFFFFF'}
          strokeOpacity={isPayment ? 0.8 : 0.14}
          strokeWidth={isPayment ? 2 : 1.25}
        />
        {/* Check icon badge */}
        <g transform={isAr ? 'translate(122, 0)' : undefined}>
          <rect x="14" y="14" width="28" height="28" rx="8" fill="#10B981" fillOpacity="0.18" />
          <path
            d="M 22 28 L 26.5 32.5 L 35 23.5"
            stroke="#34D399"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <text
          x={isAr ? 126 : 52}
          y="26"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          textAnchor="start"
          fill="#A7F3D0"
          fontSize="10.5"
          fontWeight="600"
        >
          {labels.rentTitle}
        </text>
        <text
          x={isAr ? 126 : 52}
          y="44"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          textAnchor="start"
          fill="#FFFFFF"
          fontSize="14.5"
          fontWeight="700"
          className="font-mono"
        >
          {labels.rentValue}
        </text>
        {/* Visual split progress track */}
        <rect x="14" y="58" width="150" height="8" rx="4" fill="#163F36" />
        <rect x={isAr ? 122 : 14} y="58" width="42" height="8" rx="4" fill="#34D399" />
        <rect x={isAr ? 34 : 60} y="58" width="84" height="8" rx="4" fill="#10B981" />
        <text
          x={isAr ? 164 : 14}
          y="86"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          textAnchor="start"
          fill="#6EE7B7"
          fontSize="10"
          fontWeight="600"
        >
          {labels.rentBadge}
        </text>
      </g>

      {/* ===== RIGHT MIDDLE CARD: ISOLATED SECURITY DEPOSIT VAULT ===== */}
      <g
        transform="translate(434, 159)"
        opacity={isPayment ? 1 : 0.8}
        className="transition-opacity duration-300"
      >
        <rect
          width="178"
          height="102"
          rx="14"
          fill="#15221B"
          stroke={isPayment ? '#F59E0B' : '#F59E0B'}
          strokeOpacity={isPayment ? 0.78 : 0.28}
          strokeWidth={isPayment ? 2 : 1.25}
        />
        {/* Shield Lock icon */}
        <g transform={isAr ? 'translate(122, 0)' : undefined}>
          <rect x="14" y="14" width="28" height="28" rx="8" fill="#F59E0B" fillOpacity="0.16" />
          <rect
            x="21.5"
            y="26.5"
            width="13"
            height="10"
            rx="2.5"
            stroke="#FBBF24"
            strokeWidth="2"
          />
          <path
            d="M 24.5 26.5 V 23.5 C 24.5 21.6 26 20 28 20 C 30 20 31.5 21.6 31.5 23.5 V 26.5"
            stroke="#FBBF24"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
        <text
          x={isAr ? 126 : 52}
          y="26"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          textAnchor="start"
          fill="#FDE68A"
          fontSize="10.5"
          fontWeight="600"
        >
          {labels.vaultTitle}
        </text>
        <text
          x={isAr ? 126 : 52}
          y="44"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          textAnchor="start"
          fill="#FFFFFF"
          fontSize="14.5"
          fontWeight="700"
          className="font-mono"
        >
          {labels.vaultValue}
        </text>
        {/* Isolation barrier line */}
        <line
          x1="14"
          y1="62"
          x2="164"
          y2="62"
          stroke="#F59E0B"
          strokeOpacity="0.35"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <text
          x={isAr ? 164 : 14}
          y="84"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          textAnchor="start"
          fill="#FCD34D"
          fontSize="10"
          fontWeight="600"
        >
          {labels.vaultBadge}
        </text>
      </g>

      {/* ===== RIGHT BOTTOM CARD: REAL NET PROFIT & RECEIPT ===== */}
      <g
        transform="translate(434, 278)"
        opacity={isCashflow ? 1 : 0.78}
        className="transition-opacity duration-300"
      >
        <rect
          width="178"
          height="102"
          rx="14"
          fill="#0B221D"
          stroke={isCashflow ? '#34D399' : '#FFFFFF'}
          strokeOpacity={isCashflow ? 0.8 : 0.14}
          strokeWidth={isCashflow ? 2 : 1.25}
        />
        {/* Rising mini bars */}
        <g transform={isAr ? 'translate(122, 0)' : undefined}>
          <rect x="14" y="14" width="28" height="28" rx="8" fill="#10B981" fillOpacity="0.18" />
          <rect x="20" y="30" width="4" height="7" rx="1" fill="#34D399" />
          <rect x="26" y="26" width="4" height="11" rx="1" fill="#22C58E" />
          <rect x="32" y="21" width="4" height="16" rx="1" fill="#10B981" />
        </g>

        <text
          x={isAr ? 126 : 52}
          y="26"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          textAnchor="start"
          fill="#A7F3D0"
          fontSize="10.5"
          fontWeight="600"
        >
          {labels.profitTitle}
        </text>
        <text
          x={isAr ? 126 : 52}
          y="44"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          textAnchor="start"
          fill="#34D399"
          fontSize="14.5"
          fontWeight="700"
          className="font-mono"
        >
          {labels.profitValue}
        </text>

        {/* Trend sparkline */}
        <path
          d="M 16 74 L 46 68 L 76 71 L 112 60 L 160 55"
          stroke="#34D399"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="160" cy="55" r="3.5" fill="#34D399" />

        <text
          x={isAr ? 164 : 14}
          y="90"
          direction={isAr ? 'rtl' : 'ltr'}
          unicodeBidi="isolate"
          textAnchor="start"
          fill="#A7F3D0"
          fillOpacity="0.82"
          fontSize="10"
          fontWeight="600"
        >
          {labels.profitBadge}
        </text>
      </g>
    </svg>
  );
}

/**
 * Step 1 SVG: Building & Units -> Signed Lease -> Auto Monthly Schedules.
 */
export function StepBuildingLeaseIllustration({
  className,
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 360 200"
      fill="none"
      aria-hidden="true"
      className={cn('h-auto w-full select-none', className)}
    >
      <rect width="360" height="200" rx="16" className="fill-muted/50 dark:fill-[#0B221D]" />
      {/* Subtle architectural baseline */}
      <line
        x1="24"
        y1="168"
        x2="336"
        y2="168"
        className="stroke-border"
        strokeWidth="1.5"
      />

      {/* Geometric Building */}
      <g transform="translate(34, 34)">
        <path
          d="M 2 32 L 50 4 L 98 32"
          className="stroke-foreground"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x="12"
          y="32"
          width="76"
          height="102"
          rx="6"
          className="fill-card stroke-border"
          strokeWidth="1.5"
        />
        {/* Unit grid */}
        <rect x="22" y="44" width="22" height="16" rx="3" fill="#0D7A5A" />
        <rect x="56" y="44" width="22" height="16" rx="3" fill="#10B981" />
        <rect x="22" y="68" width="22" height="16" rx="3" fill="#10B981" />
        <rect x="56" y="68" width="22" height="16" rx="3" fill="#34D399" fillOpacity="0.55" />
        <rect x="22" y="92" width="22" height="16" rx="3" fill="#0D7A5A" />
        <rect
          x="56"
          y="92"
          width="22"
          height="16"
          rx="3"
          className="fill-muted stroke-muted-foreground/40"
          strokeDasharray="3 2"
        />
        <path
          d="M 43 134 V 121 C 43 117.5 46 115 50 115 C 54 115 57 117.5 57 121 V 134 Z"
          className="fill-muted stroke-border"
          strokeWidth="1.5"
        />
      </g>

      {/* Connector arrow */}
      <path
        d="M 140 100 L 178 100"
        stroke="#10B981"
        strokeWidth="2.2"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />
      <path
        d="M 173 94 L 180 100 L 173 106"
        stroke="#10B981"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Auto-generated Lease + Monthly Schedule Stack */}
      <g transform="translate(192, 34)">
        <rect
          width="136"
          height="134"
          rx="14"
          className="fill-card stroke-border"
          strokeWidth="1.5"
        />
        {/* Header bar */}
        <rect x="14" y="14" width="54" height="8" rx="4" fill="#10B981" fillOpacity="0.3" />
        <circle cx="116" cy="18" r="6" fill="#10B981" />
        <path
          d="M 113 18 L 115.2 20.2 L 119.5 16"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* 3 Monthly Schedule Rows */}
        {[0, 1, 2].map((idx) => (
          <g key={idx} transform={`translate(14, ${38 + idx * 30})`}>
            <rect
              width="108"
              height="22"
              rx="6"
              className="fill-muted/70 dark:fill-white/[0.05]"
            />
            <circle
              cx="12"
              cy="11"
              r="4"
              fill={idx === 0 ? '#10B981' : idx === 1 ? '#F59E0B' : '#94A3B8'}
            />
            <rect
              x="22"
              y="8"
              width="42"
              height="6"
              rx="3"
              className="fill-foreground/70"
            />
            <rect
              x="76"
              y="8"
              width="24"
              height="6"
              rx="3"
              fill={idx === 0 ? '#10B981' : '#64748B'}
              fillOpacity="0.55"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}

/**
 * Step 2 SVG: Payment Split (Oldest-First FIFO) + Isolated Deposit Vault.
 */
export function StepSmartCollectionIllustration({
  className,
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 360 200"
      fill="none"
      aria-hidden="true"
      className={cn('h-auto w-full select-none', className)}
    >
      <rect width="360" height="200" rx="16" className="fill-muted/50 dark:fill-[#0B221D]" />

      {/* Incoming Payment Coin/Pill */}
      <g transform="translate(24, 52)">
        <rect
          width="92"
          height="62"
          rx="14"
          fill="#0F2D27"
          stroke="#34D399"
          strokeOpacity="0.6"
          strokeWidth="1.5"
        />
        <circle cx="24" cy="31" r="11" fill="#10B981" fillOpacity="0.22" />
        <text
          x="24"
          y="35"
          textAnchor="middle"
          fill="#34D399"
          fontSize="11"
          fontWeight="700"
          className="font-mono"
        >
          £
        </text>
        <rect x="42" y="21" width="38" height="7" rx="3.5" fill="#FFFFFF" />
        <rect x="42" y="34" width="28" height="6" rx="3" fill="#6EE7B7" fillOpacity="0.7" />
      </g>

      {/* Smooth branching pipes */}
      <path
        d="M 116 74 C 148 74, 152 46, 184 46"
        stroke="#10B981"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M 116 92 C 148 92, 152 100, 184 100"
        stroke="#10B981"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Allocation Slot 1: Oldest Overdue Cleared */}
      <g transform="translate(186, 26)">
        <rect
          width="150"
          height="38"
          rx="10"
          className="fill-card stroke-emerald-500/50"
          strokeWidth="1.5"
        />
        <circle cx="18" cy="19" r="8" fill="#10B981" fillOpacity="0.18" />
        <path
          d="M 14.5 19 L 17 21.5 L 22 16.5"
          stroke="#10B981"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="34" y="12" width="54" height="6" rx="3" className="fill-foreground/80" />
        <rect x="34" y="23" width="98" height="5" rx="2.5" fill="#10B981" />
      </g>

      {/* Allocation Slot 2: Current Month Filled */}
      <g transform="translate(186, 78)">
        <rect
          width="150"
          height="38"
          rx="10"
          className="fill-card stroke-emerald-500/40"
          strokeWidth="1.5"
        />
        <circle cx="18" cy="19" r="8" fill="#10B981" fillOpacity="0.18" />
        <path
          d="M 14.5 19 L 17 21.5 L 22 16.5"
          stroke="#10B981"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="34" y="12" width="66" height="6" rx="3" className="fill-foreground/80" />
        <rect x="34" y="23" width="76" height="5" rx="2.5" fill="#22C58E" />
      </g>

      {/* Isolation Divider */}
      <line
        x1="24"
        y1="134"
        x2="336"
        y2="134"
        stroke="#F59E0B"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeDasharray="5 4"
      />

      {/* Isolated Deposit Vault Bar */}
      <g transform="translate(24, 146)">
        <rect
          width="312"
          height="36"
          rx="10"
          fill="#F59E0B"
          fillOpacity="0.12"
          stroke="#F59E0B"
          strokeOpacity="0.45"
          strokeWidth="1.25"
        />
        <rect
          x="14"
          y="15"
          width="11"
          height="9"
          rx="2"
          stroke="#D97706"
          strokeWidth="1.8"
        />
        <path
          d="M 16.5 15 V 12.5 C 16.5 10.8 17.8 9.5 19.5 9.5 C 21.2 9.5 22.5 10.8 22.5 12.5 V 15"
          stroke="#D97706"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <rect x="34" y="15" width="110" height="6" rx="3" fill="#D97706" fillOpacity="0.8" />
        <rect x="242" y="13" width="56" height="10" rx="5" fill="#F59E0B" fillOpacity="0.28" />
      </g>
    </svg>
  );
}

/**
 * Step 3 SVG: Net Cash-Flow Chart + Instant WhatsApp/PDF Receipt.
 */
export function StepProfitReceiptIllustration({
  className,
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 360 200"
      fill="none"
      aria-hidden="true"
      className={cn('h-auto w-full select-none', className)}
    >
      <rect width="360" height="200" rx="16" className="fill-muted/50 dark:fill-[#0B221D]" />

      {/* Left: Net Cash-Flow Bar Chart Card */}
      <g transform="translate(24, 28)">
        <rect
          width="196"
          height="144"
          rx="14"
          className="fill-card stroke-border"
          strokeWidth="1.5"
        />
        {/* Horizontal grid lines */}
        <line x1="18" y1="54" x2="178" y2="54" className="stroke-border" strokeDasharray="3 3" />
        <line x1="18" y1="88" x2="178" y2="88" className="stroke-border" strokeDasharray="3 3" />
        <line x1="18" y1="122" x2="178" y2="122" className="stroke-border" />

        {/* Paired Income (emerald) & Expense (muted) bars */}
        <rect x="28" y="76" width="14" height="46" rx="3" fill="#10B981" />
        <rect x="44" y="106" width="8" height="16" rx="2" fill="#94A3B8" fillOpacity="0.55" />

        <rect x="68" y="64" width="14" height="58" rx="3" fill="#10B981" />
        <rect x="84" y="102" width="8" height="20" rx="2" fill="#94A3B8" fillOpacity="0.55" />

        <rect x="108" y="52" width="14" height="70" rx="3" fill="#22C58E" />
        <rect x="124" y="108" width="8" height="14" rx="2" fill="#94A3B8" fillOpacity="0.55" />

        <rect x="148" y="38" width="14" height="84" rx="3" fill="#0D7A5A" />
        <rect x="164" y="104" width="8" height="18" rx="2" fill="#94A3B8" fillOpacity="0.55" />

        {/* Upward Net Profit Trend Line */}
        <path
          d="M 35 66 L 75 54 L 115 44 L 155 28"
          stroke="#34D399"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="155" cy="28" r="4" fill="#10B981" />
      </g>

      {/* Right: Floating Digital Receipt + Share Bubble */}
      <g transform="translate(234, 34)">
        <rect
          width="102"
          height="132"
          rx="14"
          fill="#0F2D27"
          stroke="#34D399"
          strokeOpacity="0.5"
          strokeWidth="1.5"
        />
        {/* Verified circle */}
        <circle cx="51" cy="34" r="14" fill="#10B981" fillOpacity="0.22" />
        <path
          d="M 44.5 34 L 49 38.5 L 58 29.5"
          stroke="#34D399"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Receipt lines */}
        <rect x="20" y="60" width="62" height="6" rx="3" fill="#FFFFFF" />
        <rect x="28" y="74" width="46" height="5" rx="2.5" fill="#A7F3D0" fillOpacity="0.65" />
        <line
          x1="18"
          y1="92"
          x2="84"
          y2="92"
          stroke="#FFFFFF"
          strokeOpacity="0.16"
          strokeDasharray="3 3"
        />
        {/* Share button pill */}
        <rect x="20" y="102" width="62" height="18" rx="9" fill="#22C58E" />
        <rect x="34" y="108.5" width="34" height="5" rx="2.5" fill="#062019" />
      </g>
    </svg>
  );
}

/**
 * Interactive Reactive SVG for FIFO Payment Allocation (Section 3, Tab 1).
 */
export function FifoPipeDiagramSvg({
  incomingAmount,
  marchApplied,
  aprilApplied,
  aprilRemaining,
  advanceCredit,
  locale,
}: {
  incomingAmount: number;
  marchApplied: number;
  aprilApplied: number;
  aprilRemaining: number;
  advanceCredit: number;
  locale: SupportedLocale;
}) {
  const isAr = locale === 'ar';
  const fmt = (n: number) =>
    `${new Intl.NumberFormat('en-US').format(n)} ${isAr ? 'ج.م' : 'EGP'}`;

  const marchFillWidth = Math.round((marchApplied / 4000) * 180);
  const aprilFillWidth = Math.round((aprilApplied / 12000) * 180);
  const hasCredit = advanceCredit > 0;
  const aprilFull = aprilRemaining === 0;

  return (
    <svg
      direction="ltr"
      style={{ direction: 'ltr' }}
      viewBox="0 0 560 264"
      fill="none"
      role="img"
      aria-label={
        isAr
          ? 'رسم تفاعلي لتوزيع الدفعة تلقائياً على الأقدم أولاً'
          : 'Interactive diagram showing automatic oldest-first payment allocation'
      }
      className="h-auto w-full select-none"
    >
      <rect width="560" height="264" rx="18" fill="#0F2D27" />
      <rect
        x="0.75"
        y="0.75"
        width="558.5"
        height="262.5"
        rx="17.25"
        stroke="#34D399"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />

      {/* Left Source Node: Incoming Payment */}
      <g transform="translate(24, 86)">
        <rect
          width="148"
          height="92"
          rx="14"
          fill="#091C18"
          stroke="#34D399"
          strokeOpacity="0.65"
          strokeWidth="1.75"
        />
        <text x="74" y="30" textAnchor="middle" fill="#A7F3D0" fontSize="11" fontWeight="600">
          {isAr ? 'الدفعة المسجّلة' : 'Recorded Payment'}
        </text>
        <text x="74" y="58" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="700" className="font-mono">
          {fmt(incomingAmount)}
        </text>
        <text x="74" y="77" textAnchor="middle" fill="#6EE7B7" fontSize="10" fontWeight="600">
          {isAr ? 'توزيع تلقائي FIFO' : 'Auto Oldest-First'}
        </text>
      </g>

      {/* Branching SVG Pipes */}
      <path
        d="M 172 114 C 216 114, 218 52, 260 52"
        stroke="#34D399"
        strokeOpacity="0.32"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <motion.path
        d="M 172 114 C 216 114, 218 52, 260 52"
        stroke="#34D399"
        strokeWidth="3"
        strokeDasharray="8 8"
        strokeLinecap="round"
        animate={{ strokeDashoffset: [0, -32] }}
        transition={{ duration: 1.35, repeat: Infinity, ease: 'linear' }}
      />
      <path
        d="M 172 132 L 260 132"
        stroke={aprilFull ? '#34D399' : '#FBBF24'}
        strokeOpacity="0.32"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <motion.path
        d="M 172 132 L 260 132"
        stroke={aprilFull ? '#34D399' : '#FBBF24'}
        strokeWidth="3"
        strokeDasharray="8 8"
        strokeLinecap="round"
        animate={{ strokeDashoffset: [0, -32] }}
        transition={{ duration: 1.35, repeat: Infinity, ease: 'linear' }}
      />
      <motion.path
        d="M 172 150 C 216 150, 218 212, 260 212"
        stroke={hasCredit ? '#FBBF24' : '#94A3B8'}
        strokeDasharray={hasCredit ? '8 8' : '4 4'}
        strokeLinecap="round"
        animate={{
          strokeOpacity: hasCredit ? 0.95 : 0.25,
          strokeWidth: hasCredit ? 3 : 1.75,
          strokeDashoffset: hasCredit ? [0, -32] : 0,
        }}
        transition={{
          strokeDashoffset: hasCredit
            ? { duration: 1.35, repeat: Infinity, ease: 'linear' }
            : { duration: 0.25 },
          strokeOpacity: { duration: 0.25 },
          strokeWidth: { duration: 0.25 },
        }}
      />

      {/* Bucket 1: March Arrears (4,000) */}
      <g transform="translate(262, 20)">
        <rect
          width="274"
          height="64"
          rx="12"
          fill="#091C18"
          stroke="#34D399"
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
        <text x="16" y="24" fill="#ECFDF5" fontSize="11.5" fontWeight="700">
          {isAr ? '1. متبقي مارس (4,000)' : '1. March Arrears (4,000)'}
        </text>
        <text x="258" y="24" textAnchor="end" fill="#34D399" fontSize="11.5" fontWeight="700" className="font-mono">
          {fmt(marchApplied)}
        </text>
        <rect x="16" y="38" width="180" height="10" rx="5" fill="#153B33" />
        <motion.rect
          x="16"
          y="38"
          height="10"
          rx="5"
          fill="#10B981"
          initial={false}
          animate={{ width: marchFillWidth }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        />
        <text x="258" y="47" textAnchor="end" fill="#6EE7B7" fontSize="10" fontWeight="600">
          {isAr ? '✓ مغلق' : '✓ Closed'}
        </text>
      </g>

      {/* Bucket 2: April Rent (12,000) */}
      <g transform="translate(262, 100)">
        <rect
          width="274"
          height="64"
          rx="12"
          fill="#091C18"
          stroke={aprilFull ? '#34D399' : '#F59E0B'}
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
        <text x="16" y="24" fill="#ECFDF5" fontSize="11.5" fontWeight="700">
          {isAr ? '2. قسط أبريل (12,000)' : '2. April Rent (12,000)'}
        </text>
        <text
          x="258"
          y="24"
          textAnchor="end"
          fill={aprilFull ? '#34D399' : '#FBBF24'}
          fontSize="11.5"
          fontWeight="700"
          className="font-mono"
        >
          {fmt(aprilApplied)}
        </text>
        <rect x="16" y="38" width="180" height="10" rx="5" fill="#153B33" />
        <motion.rect
          x="16"
          y="38"
          height="10"
          rx="5"
          initial={false}
          animate={{
            width: aprilFillWidth,
            fill: aprilFull ? '#10B981' : '#F59E0B',
          }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        />
        <text
          x="258"
          y="47"
          textAnchor="end"
          fill={aprilFull ? '#6EE7B7' : '#FCD34D'}
          fontSize="10"
          fontWeight="600"
        >
          {aprilFull
            ? isAr
              ? '✓ مسدد'
              : '✓ Paid'
            : isAr
              ? `متبقي ${fmt(aprilRemaining)}`
              : `${fmt(aprilRemaining)} left`}
        </text>
      </g>

      {/* Bucket 3: Advance Credit */}
      <motion.g
        transform="translate(262, 180)"
        animate={{ opacity: hasCredit ? 1 : 0.45 }}
        transition={{ duration: 0.25 }}
      >
        <rect
          width="274"
          height="64"
          rx="12"
          fill="#091C18"
          stroke={hasCredit ? '#F59E0B' : '#FFFFFF'}
          strokeOpacity={hasCredit ? 0.65 : 0.16}
          strokeWidth="1.5"
        />
        <text x="16" y="24" fill="#ECFDF5" fontSize="11.5" fontWeight="700">
          {isAr ? '3. رصيد مقدّم لمايو' : '3. Advance Credit for May'}
        </text>
        <text
          x="258"
          y="24"
          textAnchor="end"
          fill={hasCredit ? '#FBBF24' : '#94A3B8'}
          fontSize="11.5"
          fontWeight="700"
          className="font-mono"
        >
          {fmt(advanceCredit)}
        </text>
        <rect x="16" y="38" width="180" height="10" rx="5" fill="#153B33" />
        <motion.rect
          x="16"
          y="38"
          height="10"
          rx="5"
          fill="#F59E0B"
          initial={false}
          animate={{ width: hasCredit ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        />
        <text
          x="258"
          y="47"
          textAnchor="end"
          fill={hasCredit ? '#FCD34D' : '#94A3B8'}
          fontSize="10"
          fontWeight="600"
        >
          {hasCredit
            ? isAr
              ? 'محفوظ تلقائياً'
              : 'Saved safely'
            : isAr
              ? 'لا يوجد فائض'
              : 'No surplus'}
        </text>
      </motion.g>
    </svg>
  );
}

/**
 * Isolated Security Deposit Vault Diagram SVG (Section 3, Tab 2).
 */
export function DepositVaultDiagramSvg({
  locale,
}: {
  locale: SupportedLocale;
}) {
  const isAr = locale === 'ar';

  return (
    <svg
      direction="ltr"
      style={{ direction: 'ltr' }}
      viewBox="0 0 560 264"
      fill="none"
      role="img"
      aria-label={
        isAr
          ? 'رسم يوضح فصل خزنة التأمين تماماً عن إيرادات الإيجار'
          : 'Diagram illustrating strict separation between rent revenue and security deposit vault'
      }
      className="h-auto w-full select-none"
    >
      <rect width="560" height="264" rx="18" fill="#0F2D27" />
      <rect
        x="0.75"
        y="0.75"
        width="558.5"
        height="262.5"
        rx="17.25"
        stroke="#34D399"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />

      {/* Left Track: Rent Revenue Ledger */}
      <g transform="translate(24, 30)">
        <rect
          width="224"
          height="204"
          rx="14"
          fill="#091C18"
          stroke="#34D399"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <text x="112" y="32" textAnchor="middle" fill="#6EE7B7" fontSize="12" fontWeight="700">
          {isAr ? 'دفتر إيراد الإيجار' : 'Rent Income Ledger'}
        </text>
        <rect x="22" y="52" width="180" height="44" rx="10" fill="#10B981" fillOpacity="0.14" />
        <text x="112" y="79" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="700" className="font-mono">
          {isAr ? '+12,000 ج.م / شهر' : '+12,000 EGP / mo'}
        </text>
        <text x="112" y="132" textAnchor="middle" fill="#A7F3D0" fontSize="11">
          {isAr ? 'يدخل في تقارير صافي الربح' : 'Included in Net Profit Reports'}
        </text>
        <rect x="46" y="150" width="132" height="28" rx="14" fill="#10B981" fillOpacity="0.2" />
        <text x="112" y="168" textAnchor="middle" fill="#34D399" fontSize="11" fontWeight="700">
          {isAr ? '✓ إيراد حقيقي' : '✓ Real Revenue'}
        </text>
      </g>

      {/* Center Partition Shield Wall */}
      <line
        x1="280"
        y1="26"
        x2="280"
        y2="238"
        stroke="#F59E0B"
        strokeOpacity="0.45"
        strokeWidth="2"
        strokeDasharray="6 5"
      />
      <circle cx="280" cy="132" r="22" fill="#0F2D27" stroke="#F59E0B" strokeWidth="2" />
      <rect x="273" y="130" width="14" height="11" rx="2.5" stroke="#FBBF24" strokeWidth="2" />
      <path
        d="M 276 130 V 126.5 C 276 124.5 277.8 123 280 123 C 282.2 123 284 124.5 284 126.5 V 130"
        stroke="#FBBF24"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Right Track: Isolated Deposit Vault */}
      <g transform="translate(312, 30)">
        <rect
          width="224"
          height="204"
          rx="14"
          fill="#15211A"
          stroke="#F59E0B"
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
        <text x="112" y="32" textAnchor="middle" fill="#FCD34D" fontSize="12" fontWeight="700">
          {isAr ? 'خزنة التأمين (معزولة)' : 'Deposit Vault (Isolated)'}
        </text>

        <g transform="translate(18, 50)">
          <rect width="188" height="34" rx="8" fill="#F59E0B" fillOpacity="0.14" />
          <text x="12" y="21" fill="#FEF3C7" fontSize="10.5" fontWeight="600">
            {isAr ? 'استلام التأمين' : 'Held'}
          </text>
          <text x="176" y="21" textAnchor="end" fill="#FBBF24" fontSize="11.5" fontWeight="700" className="font-mono">
            12,000
          </text>
        </g>

        <g transform="translate(18, 94)">
          <rect width="188" height="34" rx="8" fill="#EF4444" fillOpacity="0.14" />
          <text x="12" y="21" fill="#FECACA" fontSize="10.5" fontWeight="600">
            {isAr ? 'خصم صيانة' : 'Repair Deduction'}
          </text>
          <text x="176" y="21" textAnchor="end" fill="#FCA5A5" fontSize="11.5" fontWeight="700" className="font-mono">
            -1,500
          </text>
        </g>

        <g transform="translate(18, 138)">
          <rect width="188" height="34" rx="8" fill="#10B981" fillOpacity="0.14" />
          <text x="12" y="21" fill="#D1FAE5" fontSize="10.5" fontWeight="600">
            {isAr ? 'رد للمستأجر' : 'Refunded'}
          </text>
          <text x="176" y="21" textAnchor="end" fill="#34D399" fontSize="11.5" fontWeight="700" className="font-mono">
            10,500
          </text>
        </g>

        <text x="112" y="192" textAnchor="middle" fill="#FDE68A" fontSize="10" fontWeight="600">
          {isAr ? '0 ج.م تأثير على أرباح الإيجار' : '0 EGP distortion on Rent Profit'}
        </text>
      </g>
    </svg>
  );
}

/**
 * Safe Reversal & Audit Timeline SVG (Section 3, Tab 3).
 */
export function AuditReversalDiagramSvg({
  locale,
}: {
  locale: SupportedLocale;
}) {
  const isAr = locale === 'ar';

  return (
    <svg
      direction="ltr"
      style={{ direction: 'ltr' }}
      viewBox="0 0 560 264"
      fill="none"
      role="img"
      aria-label={
        isAr
          ? 'رسم يوضح عكس أي دفعة خاطئة بأمان مع سجل مراجعة كامل'
          : 'Diagram illustrating safe payment reversal with an intact audit trail'
      }
      className="h-auto w-full select-none"
    >
      <rect width="560" height="264" rx="18" fill="#0F2D27" />
      <rect
        x="0.75"
        y="0.75"
        width="558.5"
        height="262.5"
        rx="17.25"
        stroke="#34D399"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />

      {/* Connecting timeline line */}
      <line
        x1="120"
        y1="132"
        x2="440"
        y2="132"
        stroke="#34D399"
        strokeOpacity="0.45"
        strokeWidth="2.5"
        strokeDasharray="6 5"
      />

      {/* Node 1: Original Mistaken Entry */}
      <g transform="translate(26, 56)">
        <rect
          width="156"
          height="152"
          rx="14"
          fill="#091C18"
          stroke="#94A3B8"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <circle cx="78" cy="34" r="14" fill="#94A3B8" fillOpacity="0.18" />
        <text x="78" y="38" textAnchor="middle" fill="#CBD5E1" fontSize="11" fontWeight="700" className="font-mono">
          01
        </text>
        <text x="78" y="72" textAnchor="middle" fill="#CBD5E1" fontSize="11.5" fontWeight="700">
          {isAr ? 'قيد مسجّل بالخطأ' : 'Mistaken Entry'}
        </text>
        <text x="78" y="98" textAnchor="middle" fill="#94A3B8" fontSize="14" fontWeight="700" className="font-mono">
          16,000
        </text>
        <line x1="46" y1="93" x2="110" y2="93" stroke="#EF4444" strokeWidth="1.8" />
        <text x="78" y="130" textAnchor="middle" fill="#94A3B8" fontSize="10">
          {isAr ? 'محفوظ بالأرشيف' : 'Kept in history'}
        </text>
      </g>

      {/* Node 2: Clean Reversal Entry */}
      <g transform="translate(202, 56)">
        <rect
          width="156"
          height="152"
          rx="14"
          fill="#15211A"
          stroke="#F59E0B"
          strokeOpacity="0.65"
          strokeWidth="1.75"
        />
        <circle cx="78" cy="34" r="14" fill="#F59E0B" fillOpacity="0.2" />
        <text x="78" y="38" textAnchor="middle" fill="#FBBF24" fontSize="12" fontWeight="700">
          ↺
        </text>
        <text x="78" y="72" textAnchor="middle" fill="#FEF3C7" fontSize="11.5" fontWeight="700">
          {isAr ? 'عكس موثّق بالسبب' : 'Logged Reversal'}
        </text>
        <text x="78" y="98" textAnchor="middle" fill="#FBBF24" fontSize="14" fontWeight="700" className="font-mono">
          -16,000
        </text>
        <text x="78" y="130" textAnchor="middle" fill="#FDE68A" fontSize="10">
          {isAr ? 'بدون حذف صامت' : 'Zero silent deletes'}
        </text>
      </g>

      {/* Node 3: Schedule Restored */}
      <g transform="translate(378, 56)">
        <rect
          width="156"
          height="152"
          rx="14"
          fill="#091C18"
          stroke="#34D399"
          strokeOpacity="0.7"
          strokeWidth="1.75"
        />
        <circle cx="78" cy="34" r="14" fill="#10B981" fillOpacity="0.2" />
        <path
          d="M 72 34 L 76.2 38.2 L 84.5 29.8"
          stroke="#34D399"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x="78" y="72" textAnchor="middle" fill="#ECFDF5" fontSize="11.5" fontWeight="700">
          {isAr ? 'تحديث الأقساط تلقائياً' : 'Schedule Restored'}
        </text>
        <rect x="28" y="86" width="100" height="22" rx="11" fill="#10B981" fillOpacity="0.18" />
        <text x="78" y="101" textAnchor="middle" fill="#34D399" fontSize="10.5" fontWeight="700">
          {isAr ? 'أرصدة متطابقة 100%' : '100% Reconciled'}
        </text>
        <text x="78" y="132" textAnchor="middle" fill="#A7F3D0" fontSize="10">
          {isAr ? 'جاهز لقيد صحيح' : 'Ready to re-record'}
        </text>
      </g>
    </svg>
  );
}

/**
 * 4 High-Craft Spot SVG Illustrations for the Interactive Capabilities Explorer.
 */
export function ReportsSpotSvg({ className }: { className?: string }) {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 112 76"
      fill="none"
      aria-hidden="true"
      className={cn('h-16 w-auto shrink-0 drop-shadow-sm', className)}
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="4" y1="0" x2="108" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#164238" />
          <stop offset="55%" stopColor="#0E2B25" />
          <stop offset="100%" stopColor="#071612" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx="36" cy="24" r="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-bar1`} x1="0" y1="42" x2="0" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={`${uid}-bar2`} x1="0" y1="30" x2="0" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#0D9F6E" />
        </linearGradient>
        <linearGradient id={`${uid}-bar3`} x1="0" y1="18" x2="0" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <rect width="112" height="76" rx="13" fill={`url(#${uid}-bg)`} />
      <rect width="112" height="76" rx="13" fill={`url(#${uid}-glow)`} />
      <rect x="0.75" y="0.75" width="110.5" height="74.5" rx="12.25" stroke="#6EE7B7" strokeOpacity="0.24" strokeWidth="1.2" />
      {/* Precision baseline & chart guide hairlines */}
      <line x1="12" y1="32" x2="62" y2="32" stroke="#A7F3D0" strokeOpacity="0.1" strokeWidth="1" strokeDasharray="2 3" />
      <line x1="12" y1="47" x2="62" y2="47" stroke="#A7F3D0" strokeOpacity="0.1" strokeWidth="1" strokeDasharray="2 3" />
      <line x1="12" y1="62" x2="62" y2="62" stroke="#6EE7B7" strokeOpacity="0.28" strokeWidth="1" />
      {/* Ascending financial bars */}
      <rect x="14" y="44" width="11" height="18" rx="3" fill={`url(#${uid}-bar1)`} />
      <rect x="30" y="33" width="11" height="29" rx="3" fill={`url(#${uid}-bar2)`} />
      <rect x="46" y="21" width="11" height="41" rx="3" fill={`url(#${uid}-bar3)`} />
      {/* Rising cash-flow sparkline */}
      <path d="M 19.5 39 L 35.5 27.5 L 51.5 16" stroke="#A7F3D0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="51.5" cy="16" r="2.6" fill="#6EE7B7" stroke="#0B221D" strokeWidth="1.1" />
      {/* Exportable Spreadsheet Card */}
      <rect x="68" y="13" width="32" height="50" rx="7.5" fill="#081C17" stroke="#34D399" strokeOpacity="0.45" strokeWidth="1.2" />
      <rect x="74" y="20" width="20" height="4" rx="2" fill="#A7F3D0" />
      <rect x="74" y="28" width="13" height="3" rx="1.5" fill="#6EE7B7" fillOpacity="0.55" />
      <rect x="74" y="34" width="17" height="3" rx="1.5" fill="#34D399" fillOpacity="0.35" />
      <rect x="74" y="43" width="20" height="13" rx="4" fill="#10B981" />
      <path d="M 80.5 49.5 L 83.2 52.2 L 88 47" stroke="#062019" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ReceiptSpotSvg({ className }: { className?: string }) {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 112 76"
      fill="none"
      aria-hidden="true"
      className={cn('h-16 w-auto shrink-0 drop-shadow-sm', className)}
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="4" y1="0" x2="108" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#164238" />
          <stop offset="55%" stopColor="#0E2B25" />
          <stop offset="100%" stopColor="#071612" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx="80" cy="44" r="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-badge`} x1="64" y1="26" x2="96" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      <rect width="112" height="76" rx="13" fill={`url(#${uid}-bg)`} />
      <rect width="112" height="76" rx="13" fill={`url(#${uid}-glow)`} />
      <rect x="0.75" y="0.75" width="110.5" height="74.5" rx="12.25" stroke="#6EE7B7" strokeOpacity="0.24" strokeWidth="1.2" />
      {/* Back receipt sheet shadow */}
      <rect x="20" y="15" width="48" height="50" rx="8" fill="#10B981" fillOpacity="0.16" />
      {/* Crisp Receipt Document */}
      <rect x="15" y="11" width="50" height="54" rx="8" fill="#F8FAFC" />
      <rect x="15" y="11" width="50" height="12" rx="8" fill="#0F2D27" />
      <rect x="15" y="18" width="50" height="5" fill="#0F2D27" />
      <rect x="22" y="15.5" width="22" height="3.5" rx="1.75" fill="#6EE7B7" />
      <rect x="22" y="29" width="34" height="4" rx="2" fill="#0F2D27" fillOpacity="0.85" />
      <rect x="22" y="37" width="24" height="3.5" rx="1.75" fill="#94A3B8" />
      <line x1="22" y1="45.5" x2="58" y2="45.5" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="2 2" />
      <rect x="22" y="50.5" width="26" height="5" rx="2.5" fill="#10B981" />
      {/* Verified Check Seal */}
      <circle cx="80" cy="44" r="18" fill={`url(#${uid}-badge)`} stroke="#ECFDF5" strokeOpacity="0.45" strokeWidth="1.4" />
      <path d="M 72.5 44 L 77.5 49 L 87.5 38.5" stroke="#062019" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function VaultSpotSvg({ className }: { className?: string }) {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 112 76"
      fill="none"
      aria-hidden="true"
      className={cn('h-16 w-auto shrink-0 drop-shadow-sm', className)}
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="4" y1="0" x2="108" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#164238" />
          <stop offset="55%" stopColor="#0E2B25" />
          <stop offset="100%" stopColor="#071612" />
        </linearGradient>
        <radialGradient id={`${uid}-amber`} cx="80" cy="40" r="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="112" height="76" rx="13" fill={`url(#${uid}-bg)`} />
      <rect width="112" height="76" rx="13" fill={`url(#${uid}-amber)`} />
      <rect x="0.75" y="0.75" width="110.5" height="74.5" rx="12.25" stroke="#6EE7B7" strokeOpacity="0.24" strokeWidth="1.2" />
      {/* Layered Archived Files */}
      <rect x="19" y="13" width="46" height="36" rx="7" fill="#10362D" stroke="#34D399" strokeOpacity="0.28" strokeWidth="1.1" />
      <rect x="14" y="21" width="52" height="41" rx="8" fill="#0A231D" stroke="#34D399" strokeOpacity="0.52" strokeWidth="1.2" />
      <rect x="22" y="30" width="26" height="4.5" rx="2.25" fill="#A7F3D0" />
      <rect x="22" y="39" width="18" height="3.5" rx="1.75" fill="#6EE7B7" fillOpacity="0.65" />
      <rect x="22" y="47" width="32" height="3" rx="1.5" fill="#34D399" fillOpacity="0.35" />
      {/* Security Vault Lock Badge */}
      <circle cx="80" cy="40" r="18" fill="#182018" stroke="#F59E0B" strokeOpacity="0.9" strokeWidth="1.6" />
      <circle cx="80" cy="40" r="14" stroke="#FBBF24" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="2 2.5" />
      <rect x="73" y="39" width="14" height="10.5" rx="2.8" fill="#F59E0B" fillOpacity="0.18" stroke="#FBBF24" strokeWidth="1.9" />
      <path d="M 76 39 V 35.5 C 76 33.4 77.8 31.8 80 31.8 C 82.2 31.8 84 33.4 84 35.5 V 39" stroke="#FBBF24" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="80" cy="44" r="1.4" fill="#FDE68A" />
    </svg>
  );
}

export function AlertsUnitsSpotSvg({ className }: { className?: string }) {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 112 76"
      fill="none"
      aria-hidden="true"
      className={cn('h-16 w-auto shrink-0 drop-shadow-sm', className)}
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="4" y1="0" x2="108" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#164238" />
          <stop offset="55%" stopColor="#0E2B25" />
          <stop offset="100%" stopColor="#071612" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`} cx="84" cy="38" r="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="112" height="76" rx="13" fill={`url(#${uid}-bg)`} />
      <rect width="112" height="76" rx="13" fill={`url(#${uid}-glow)`} />
      <rect x="0.75" y="0.75" width="110.5" height="74.5" rx="12.25" stroke="#6EE7B7" strokeOpacity="0.24" strokeWidth="1.2" />
      {/* Multi-floor unit matrix */}
      <rect x="14" y="15" width="23" height="19" rx="5" fill="#10B981" />
      <rect x="19" y="22.5" width="13" height="3.5" rx="1.75" fill="#062019" fillOpacity="0.45" />
      <rect x="41" y="15" width="23" height="19" rx="5" fill="#34D399" fillOpacity="0.75" />
      <rect x="46" y="22.5" width="13" height="3.5" rx="1.75" fill="#062019" fillOpacity="0.35" />
      <rect x="14" y="39" width="23" height="19" rx="5" fill="#6EE7B7" fillOpacity="0.82" />
      <rect x="19" y="46.5" width="13" height="3.5" rx="1.75" fill="#062019" fillOpacity="0.35" />
      <rect x="41" y="39" width="23" height="19" rx="5" fill="#081C17" stroke="#34D399" strokeOpacity="0.5" strokeWidth="1.2" strokeDasharray="3 2.5" />
      {/* Smart Alert Bell */}
      <circle cx="84" cy="38" r="17" fill="#0D2C24" stroke="#34D399" strokeOpacity="0.65" strokeWidth="1.4" />
      <path d="M 84 28.5 C 80.2 28.5 77.5 31.2 77.5 35 V 40 L 75.5 43.2 H 92.5 L 90.5 40 V 35 C 90.5 31.2 87.8 28.5 84 28.5 Z" fill="#34D399" />
      <path d="M 81.5 45.2 C 82 46.5 82.9 47.2 84 47.2 C 85.1 47.2 86 46.5 86.5 45.2" stroke="#6EE7B7" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="93" cy="27" r="4.6" fill="#F59E0B" stroke="#081A16" strokeWidth="1.6" />
    </svg>
  );
}
