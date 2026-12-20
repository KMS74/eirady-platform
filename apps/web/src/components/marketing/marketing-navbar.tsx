'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import { Menu, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import { LocaleSwitcher } from '@/components/layout/locale-switcher';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Button } from '@/components/ui/button';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';
import { cn } from '@/lib/utils';

export interface MarketingNavbarProps {
  isAuthenticated: boolean;
}

export function MarketingNavbar({ isAuthenticated }: MarketingNavbarProps) {
  const locale = useLocale() as SupportedLocale;
  const pathname = usePathname();
  const tApp = useTranslations('app');
  const copy = MARKETING_CONTENT[locale].nav;
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navLinks = [
    { href: '/#how-it-works', label: copy.howItWorks, matchPath: null },
    { href: '/#features', label: copy.features, matchPath: null },
    { href: '/pricing', label: copy.pricing, matchPath: '/pricing' },
    { href: '/#user-guide', label: copy.userGuide, matchPath: null },
  ] as const;

  return (
    <header className="glass-bar sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <BrandLogoMark size="md" />
          <span className="font-display text-base font-bold tracking-tight text-foreground">
            {tApp('brand')}
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-xl border border-border/70 bg-muted/45 p-1 dark:bg-white/[0.03] lg:flex"
        >
          {navLinks.map((item) => {
            const isActive =
              item.matchPath !== null && pathname === item.matchPath;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                  isActive
                    ? 'bg-card font-semibold text-foreground shadow-xs dark:bg-white/[0.09]'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-0.5 dark:bg-white/[0.03] sm:flex">
            <ThemeToggle />
            <LocaleSwitcher />
          </div>

          {isAuthenticated ? (
            <Button
              render={<Link href="/dashboard" />}
              nativeButton={false}
              size="sm"
              className="h-8 px-2.5 text-xs sm:h-9 sm:px-4 sm:text-sm"
            >
              {copy.openDashboard}
            </Button>
          ) : (
            <>
              {/* Compact primary CTA visible even on mobile header */}
              <Button
                render={<Link href="/register" />}
                nativeButton={false}
                size="sm"
                className="h-8 px-3 text-xs sm:hidden"
              >
                {copy.createAccount}
              </Button>

              <div className="hidden items-center gap-2 sm:flex">
                <Button
                  render={<Link href="/login" />}
                  nativeButton={false}
                  variant="ghost"
                  size="sm"
                  className="h-9 px-3.5"
                >
                  {copy.signIn}
                </Button>
                <Button
                  render={<Link href="/register" />}
                  nativeButton={false}
                  size="sm"
                  className="h-9 px-4"
                >
                  {copy.createAccount}
                </Button>
              </div>
            </>
          )}

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9 lg:hidden"
            aria-label={copy.menuLabel}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-border bg-card px-4 pb-5 pt-3 shadow-lg md:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((item) => {
              const isActive =
                item.matchPath !== null && pathname === item.matchPath;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-brand/12 font-semibold text-brand dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'text-foreground hover:bg-muted/70',
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 space-y-3 border-t border-border/80 pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <LocaleSwitcher />
              </div>
            </div>

            {isAuthenticated ? (
              <Button
                render={
                  <Link href="/dashboard" onClick={() => setMobileOpen(false)} />
                }
                nativeButton={false}
                size="sm"
                className="h-10 w-full"
              >
                {copy.openDashboard}
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  render={
                    <Link href="/login" onClick={() => setMobileOpen(false)} />
                  }
                  nativeButton={false}
                  variant="outline"
                  size="sm"
                  className="h-10"
                >
                  {copy.signIn}
                </Button>
                <Button
                  render={
                    <Link
                      href="/register"
                      onClick={() => setMobileOpen(false)}
                    />
                  }
                  nativeButton={false}
                  size="sm"
                  className="h-10"
                >
                  {copy.createAccount}
                </Button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
