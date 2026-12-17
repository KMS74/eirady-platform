'use client';

import * as React from 'react';
import type { SupportedLocale } from '@pms/shared';
import { Menu, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import { LocaleSwitcher } from '@/components/layout/locale-switcher';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Button } from '@/components/ui/button';
import { MARKETING_CONTENT } from '@/lib/content/marketing-content';

export interface MarketingNavbarProps {
  isAuthenticated: boolean;
}

export function MarketingNavbar({ isAuthenticated }: MarketingNavbarProps) {
  const locale = useLocale() as SupportedLocale;
  const tApp = useTranslations('app');
  const copy = MARKETING_CONTENT[locale].nav;
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navLinks = [
    { href: '/#how-it-works', label: copy.howItWorks },
    { href: '/#features', label: copy.features },
    { href: '/pricing', label: copy.pricing },
    { href: '/#user-guide', label: copy.userGuide },
  ] as const;

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <BrandLogoMark size="md" />
          <span className="font-display text-base font-bold tracking-tight text-foreground">
            {tApp('brand')}
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 sm:flex">
            <ThemeToggle />
            <LocaleSwitcher />
          </div>

          {isAuthenticated ? (
            <Button
              asChild
              size="sm"
              className="h-9 bg-brand px-4 text-brand-foreground hover:bg-brand/90"
            >
              <Link href="/dashboard">{copy.openDashboard}</Link>
            </Button>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button asChild variant="ghost" size="sm" className="h-9 px-3.5">
                <Link href="/login">{copy.signIn}</Link>
              </Button>
              <Button
                asChild
                size="sm"
                className="h-9 bg-brand px-4 text-brand-foreground hover:bg-brand/90"
              >
                <Link href="/register">{copy.createAccount}</Link>
              </Button>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-9 w-9 md:hidden"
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
        <div className="border-t border-border bg-card px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <LocaleSwitcher />
            </div>

            {isAuthenticated ? (
              <Button
                asChild
                size="sm"
                className="bg-brand text-brand-foreground hover:bg-brand/90"
              >
                <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                  {copy.openDashboard}
                </Link>
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href="/login" onClick={() => setMobileOpen(false)}>
                    {copy.signIn}
                  </Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  className="bg-brand text-brand-foreground hover:bg-brand/90"
                >
                  <Link href="/register" onClick={() => setMobileOpen(false)}>
                    {copy.createAccount}
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
