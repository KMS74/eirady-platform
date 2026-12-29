'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import { ArrowLeft, ArrowRight, Smartphone, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { EIRADY_EASE } from '@/components/motion/motion-primitives';

const DISMISS_KEY = 'eirady:mobile-app-banner-dismissed:v1';
const DISMISS_EVENT = 'eirady:mobile-app-banner-change';

interface MobileAppBannerCopy {
  badge: string;
  message: string;
  cta: string;
  dismissLabel: string;
}

const COPY: Record<SupportedLocale, MobileAppBannerCopy> = {
  ar: {
    badge: 'قريباً',
    message:
      'تطبيق إيرادي للموبايل (iOS وأندرويد) في الطريق — متاح مجاناً لكل المستخدمين على كل الباقات.',
    cta: 'اعرف المزيد',
    dismissLabel: 'إخفاء الإعلان',
  },
  en: {
    badge: 'Coming soon',
    message:
      'The Eirady mobile app (iOS & Android) is on its way — included free for all users on every plan.',
    cta: 'Learn more',
    dismissLabel: 'Dismiss announcement',
  },
};

function subscribeDismissed(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(DISMISS_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(DISMISS_EVENT, onStoreChange);
  };
}

function getDismissedSnapshot() {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

function getDismissedServerSnapshot() {
  return true;
}

export function MobileAppBanner() {
  const locale = useLocale() as SupportedLocale;
  const isArabic = locale === 'ar';
  const copy = COPY[locale];
  const DirectionalArrow = isArabic ? ArrowLeft : ArrowRight;
  const reduce = useReducedMotion() ?? false;

  const isDismissed = React.useSyncExternalStore(
    subscribeDismissed,
    getDismissedSnapshot,
    getDismissedServerSnapshot,
  );

  const handleDismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors (e.g. private browsing)
    }
    window.dispatchEvent(new Event(DISMISS_EVENT));
  };

  return (
    <AnimatePresence initial={false}>
      {!isDismissed ? (
        <motion.div
          key="mobile-app-banner"
          initial={reduce ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
          transition={{ duration: 0.28, ease: EIRADY_EASE }}
          className="overflow-hidden border-b border-emerald-500/25 bg-linear-to-r from-emerald-500/12 via-teal-500/8 to-emerald-500/12 text-xs text-foreground print:hidden"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                  {!reduce ? (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                  ) : null}
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                </span>
                <Smartphone className="h-3 w-3" aria-hidden="true" />
                <span>{copy.badge}</span>
              </span>
              <span className="min-w-0 font-medium leading-snug text-foreground/90">
                {copy.message}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/#mobile-app"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-brand transition-colors hover:bg-brand/10"
              >
                <span>{copy.cta}</span>
                <DirectionalArrow
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
              </Link>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label={copy.dismissLabel}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
