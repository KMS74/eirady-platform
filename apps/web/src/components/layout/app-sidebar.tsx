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
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';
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
  { href: '/payments', labelKey: 'payments', icon: Wallet },
  { href: '/expenses', labelKey: 'expenses', icon: Receipt },
  { href: '/reports', labelKey: 'reports', icon: BarChart3, badge: 'P4' },
];

export function AppSidebar() {
  const pathname = usePathname();
  const tApp = useTranslations('app');
  const tNav = useTranslations('nav');
  const { setOpenMobile } = useSidebar();

  const closeMobile = () => setOpenMobile(false);

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive =
      pathname === item.href || pathname.startsWith(`${item.href}/`);
    const label = tNav(item.labelKey);

    return (
      <SidebarMenuItem key={item.href}>
        <SidebarMenuButton asChild isActive={isActive} tooltip={label}>
          <Link href={item.href} onClick={closeMobile}>
            {isActive ? (
              <span
                aria-hidden
                className="absolute inset-y-2 start-0 w-1 rounded-e-full bg-emerald-400 group-data-[collapsible=icon]:inset-y-2.5"
              />
            ) : null}
            <Icon
              className={cn(
                'h-[18px] w-[18px] shrink-0 transition-colors',
                isActive
                  ? 'text-emerald-400'
                  : 'text-sidebar-foreground/55 group-hover/btn:text-sidebar-foreground/90',
              )}
            />
            <span className="truncate group-data-[collapsible=icon]:hidden">
              {label}
            </span>
            {item.badge ? (
              <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>
            ) : null}
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  };

  return (
    <Sidebar collapsible="icon">
      {/* Brand Header */}
      <SidebarHeader>
        <Link
          href="/dashboard"
          onClick={closeMobile}
          className="flex min-w-0 items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-400/35">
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
          <div className="flex min-w-0 flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate font-display text-base font-bold tracking-tight text-white">
              {tApp('brand')}
            </span>
            <span className="truncate text-[11px] text-sidebar-foreground/55">
              EGP • Cairo
            </span>
          </div>
        </Link>
      </SidebarHeader>

      {/* Grouped Navigation */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{tNav('groupPortfolio')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{CORE_NAV.map(renderNavItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel>{tNav('groupFinance')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{FINANCE_NAV.map(renderNavItem)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Settings Footer */}
      <SidebarFooter>
        <SidebarMenu>
          {renderNavItem({
            href: '/settings',
            labelKey: 'settings',
            icon: Settings,
          })}
        </SidebarMenu>
      </SidebarFooter>

      {/* Interactive Edge Rail */}
      <SidebarRail />
    </Sidebar>
  );
}
