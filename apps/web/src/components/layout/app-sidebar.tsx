'use client';

import * as React from 'react';
import {
  BarChart3,
  Building2,
  CalendarClock,
  DoorOpen,
  FileSignature,
  LayoutDashboard,
  Receipt,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  labelKey:
    | 'dashboard'
    | 'properties'
    | 'units'
    | 'tenants'
    | 'leases'
    | 'rentSchedules'
    | 'payments'
    | 'expenses'
    | 'reports'
    | 'settings';
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const CORE_NAV: readonly NavItem[] = [
  { href: '/dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
  { href: '/properties', labelKey: 'properties', icon: Building2 },
  { href: '/units', labelKey: 'units', icon: DoorOpen },
  { href: '/tenants', labelKey: 'tenants', icon: Users },
  { href: '/leases', labelKey: 'leases', icon: FileSignature },
  { href: '/rent-schedules', labelKey: 'rentSchedules', icon: CalendarClock },
];

const FINANCE_NAV: readonly NavItem[] = [
  { href: '/payments', labelKey: 'payments', icon: Wallet, badge: 'P3' },
  { href: '/expenses', labelKey: 'expenses', icon: Receipt, badge: 'P3' },
  { href: '/reports', labelKey: 'reports', icon: BarChart3, badge: 'P4' },
];

export function AppSidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const tApp = useTranslations('app');
  const tNav = useTranslations('nav');

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive =
      pathname === item.href || pathname.startsWith(`${item.href}/`);

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onCloseMobile}
        className={cn(
          'group relative flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
          isActive
            ? 'bg-sidebar-accent text-white'
            : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-white',
        )}
      >
        {isActive ? (
          <span
            aria-hidden
            className="absolute inset-y-2 start-0 w-1 rounded-e-full bg-emerald-400"
          />
        ) : null}
        <span className="flex items-center gap-3">
          <Icon
            className={cn(
              'h-4 w-4 shrink-0 transition-colors',
              isActive
                ? 'text-emerald-400'
                : 'text-sidebar-foreground/50 group-hover:text-sidebar-foreground/85',
            )}
          />
          <span>{tNav(item.labelKey)}</span>
        </span>
        {item.badge ? (
          <span className="rounded-md border border-sidebar-border bg-sidebar/60 px-1.5 py-0.5 text-[10px] font-medium text-sidebar-foreground/60">
            {item.badge}
          </span>
        ) : null}
      </Link>
    );
  };

  const navContent = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-5">
        <Link
          href="/dashboard"
          onClick={onCloseMobile}
          className="flex items-center gap-3"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-400/35">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5 text-emerald-400"
              aria-hidden="true"
            >
              <path
                d="M4 20V8.5L12 3L20 8.5V20"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9 20V13H15V20"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M8.5 9.5H15.5"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-display text-base font-bold tracking-tight text-white">
              {tApp('brand')}
            </span>
            <span className="text-[11px] text-sidebar-foreground/55">
              EGP • Cairo
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1.5 text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <div className="space-y-1">{CORE_NAV.map(renderNavItem)}</div>

        <div className="border-t border-sidebar-border/80 pt-4">
          <div className="space-y-1">{FINANCE_NAV.map(renderNavItem)}</div>
        </div>
      </nav>

      {/* Settings Footer */}
      <div className="border-t border-sidebar-border p-3">
        {renderNavItem({
          href: '/settings',
          labelKey: 'settings',
          icon: Settings,
        })}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-e border-sidebar-border lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] shrink-0 shadow-2xl">
            {navContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
