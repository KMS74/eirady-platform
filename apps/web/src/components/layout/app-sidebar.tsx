'use client';

import * as React from 'react';
import {
  BarChart3,
  BookOpen,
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
import { BrandLogoMark } from '@/components/brand/brand-logo';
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
    | 'userGuide'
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
  { href: '/reports', labelKey: 'reports', icon: BarChart3 },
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
                className="absolute inset-y-2 start-0 w-1 rounded-e-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)] group-data-[collapsible=icon]:inset-y-2.5"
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
          <BrandLogoMark size="md" />
          <div className="flex min-w-0 flex-col leading-tight group-data-[collapsible=icon]:hidden">
            <span className="truncate font-display text-base font-bold tracking-tight text-white">
              {tApp('brand')}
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

      {/* User Guide & Settings Footer */}
      <SidebarFooter>
        <SidebarMenu>
          {renderNavItem({
            href: '/guide',
            labelKey: 'userGuide',
            icon: BookOpen,
          })}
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
