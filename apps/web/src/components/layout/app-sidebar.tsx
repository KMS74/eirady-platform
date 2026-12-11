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
  upcoming?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { href: '/dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
  { href: '/properties', labelKey: 'properties', icon: Building2 },
  { href: '/units', labelKey: 'units', icon: DoorOpen },
  { href: '/tenants', labelKey: 'tenants', icon: Users },
  {
    href: '/leases',
    labelKey: 'leases',
    icon: FileSignature,
    upcoming: true,
  },
  {
    href: '/rent-schedules',
    labelKey: 'rentSchedules',
    icon: CalendarClock,
    upcoming: true,
  },
  {
    href: '/payments',
    labelKey: 'payments',
    icon: Wallet,
    upcoming: true,
  },
  {
    href: '/expenses',
    labelKey: 'expenses',
    icon: Receipt,
    upcoming: true,
  },
  {
    href: '/reports',
    labelKey: 'reports',
    icon: BarChart3,
    upcoming: true,
  },
  { href: '/settings', labelKey: 'settings', icon: Settings },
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

  const navContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <Link
          href="/dashboard"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 font-bold text-slate-950">
            £
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-white">
              {tApp('brand')}
            </span>
            <span className="text-[11px] text-slate-400">EGP • Cairo</span>
          </div>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={cn(
                'flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white',
              )}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    isActive ? 'text-emerald-400' : 'text-slate-400',
                  )}
                />
                <span>{tNav(item.labelKey)}</span>
              </span>
              {item.upcoming ? (
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                  P2+
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-e border-slate-800 lg:block">
        {navContent}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] shrink-0">
            {navContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
