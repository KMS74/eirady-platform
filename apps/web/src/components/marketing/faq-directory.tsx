'use client';

import * as React from 'react';
import type { SupportedLocale } from '@eirady/shared';
import { BookOpen, MessageSquare, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  EIRADY_EASE,
  EIRADY_SPRING,
  MotionReveal,
} from '@/components/motion/motion-primitives';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  FAQ_CONTENT,
  type FaqCategoryId,
} from '@/lib/content/faq-content';
import { cn } from '@/lib/utils';

const VALID_CATEGORIES = new Set<FaqCategoryId>([
  'all',
  'getting-started',
  'leases-payments',
  'deposits-reports',
  'pricing-billing',
  'security-data',
]);

export function FaqDirectory() {
  const locale = useLocale() as SupportedLocale;
  const copy = FAQ_CONTENT[locale];
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawCategory = searchParams.get('category') as FaqCategoryId | null;
  const initialCategory: FaqCategoryId =
    rawCategory && VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'all';
  const initialQuery = searchParams.get('q') ?? '';

  const [activeCategory, setActiveCategory] =
    React.useState<FaqCategoryId>(initialCategory);
  const [query, setQuery] = React.useState(initialQuery);
  const deferredQuery = React.useDeferredValue(query);

  const syncUrl = React.useCallback(
    (nextCategory: FaqCategoryId, nextQuery: string) => {
      const params = new URLSearchParams();
      if (nextCategory !== 'all') {
        params.set('category', nextCategory);
      }
      if (nextQuery.trim()) {
        params.set('q', nextQuery.trim());
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const handleCategoryChange = (cat: FaqCategoryId) => {
    setActiveCategory(cat);
    syncUrl(cat, query);
  };

  const handleQueryChange = (nextVal: string) => {
    setQuery(nextVal);
    syncUrl(activeCategory, nextVal);
  };

  const handleReset = () => {
    setActiveCategory('all');
    setQuery('');
    syncUrl('all', '');
  };

  const normalizedQuery = deferredQuery.trim().toLowerCase();
  const filteredItems = copy.items.filter((item) => {
    const matchesCategory =
      activeCategory === 'all' || item.category === activeCategory;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    return (
      item.question.toLowerCase().includes(normalizedQuery) ||
      item.answer.toLowerCase().includes(normalizedQuery)
    );
  });

  const categoryLabels = React.useMemo(
    () =>
      Object.fromEntries(
        copy.categories.map((cat) => [cat.id, cat.label]),
      ) as Record<FaqCategoryId, string>,
    [copy.categories],
  );

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      {/* Search + Category Controls */}
      <div className="space-y-4">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchLabel}
            autoComplete="off"
            className="h-12 ps-10 pe-10 text-sm"
          />
          {query ? (
            <button
              type="button"
              onClick={() => handleQueryChange('')}
              aria-label={copy.clearSearchLabel}
              className="absolute end-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div
          role="tablist"
          aria-label={copy.headerMeta}
          className="flex flex-wrap gap-2"
        >
          {copy.categories.map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleCategoryChange(cat.id)}
                className={cn(
                  'relative rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:text-sm',
                  isSelected
                    ? 'border-transparent text-brand-foreground'
                    : 'border-border/80 bg-card text-muted-foreground hover:border-brand/35 hover:text-foreground',
                )}
              >
                {isSelected ? (
                  <motion.span
                    layoutId="faq-category-pill"
                    transition={EIRADY_SPRING}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-brand shadow-xs"
                  />
                ) : null}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}
        </div>

        <p
          aria-live="polite"
          className="text-xs font-medium text-muted-foreground"
        >
          {copy.resultsCountLabel(filteredItems.length)}
        </p>
      </div>

      {/* Accordion Results or Empty State */}
      <AnimatePresence mode="wait" initial={false}>
        {filteredItems.length === 0 ? (
          <motion.div
            key="faq-empty"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: EIRADY_EASE }}
            className="glass-panel flex flex-col items-center justify-center gap-4 rounded-2xl px-6 py-14 text-center"
          >
            <p className="font-display text-lg font-bold text-foreground">
              {copy.emptyTitle}
            </p>
            <p className="max-w-md text-sm text-muted-foreground">
              {copy.emptySubtitle}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Button type="button" variant="outline" size="sm" onClick={handleReset}>
                {copy.emptyResetLabel}
              </Button>
              <Button
                render={<Link href="/contact" />}
                nativeButton={false}
                size="sm"
                className="gap-1.5"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.contactCtaLabel}</span>
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={`faq-list-${activeCategory}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: EIRADY_EASE }}
            className="glass-panel rounded-2xl px-5 py-2 sm:px-7"
          >
            <Accordion defaultValue={[filteredItems[0]?.id ?? '']}>
              {filteredItems.map((item) => (
                <AccordionItem key={item.id} value={item.id}>
                  <AccordionTrigger className="font-display text-sm sm:text-base">
                    <span className="flex flex-col gap-1">
                      {activeCategory === 'all' ? (
                        <span className="text-[11px] font-medium text-brand">
                          {categoryLabels[item.category]}
                        </span>
                      ) : null}
                      <span>{item.question}</span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="text-xs sm:text-sm">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Still Need Help Card */}
      <MotionReveal>
        <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-emerald-400/20 bg-[#0F2D27] p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div className="max-w-xl space-y-1.5">
          <h2 className="font-display text-lg font-bold text-white sm:text-xl">
            {copy.stillNeedHelpTitle}
          </h2>
          <p className="text-xs leading-relaxed text-emerald-100/80 sm:text-sm">
            {copy.stillNeedHelpSubtitle}
          </p>
        </div>
        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
          <Button
            render={<Link href="/contact" />}
            nativeButton={false}
            size="sm"
            className="h-10 gap-1.5 bg-emerald-400 px-4 text-[#062019] hover:bg-emerald-300"
          >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            <span>{copy.contactCtaLabel}</span>
          </Button>
          <Button
            render={<Link href="/guide" />}
            nativeButton={false}
            variant="outline"
            size="sm"
            className="h-10 gap-1.5 border-white/20 bg-white/[0.06] px-4 text-white hover:bg-white/[0.12] hover:text-white"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>{copy.guideCtaLabel}</span>
          </Button>
        </div>
      </div>
      </MotionReveal>
    </div>
  );
}
