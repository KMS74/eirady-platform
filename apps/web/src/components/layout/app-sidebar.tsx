'use client';

import * as React from 'react';
import { PlanCode, SubscriptionStatus } from '@pms/shared';
import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarClock,
  CreditCard,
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
import { useEntitlements } from '@/features/billing/hooks';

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
  const tBill = useTranslations('billing');
  const { setOpenMobile } = useSidebar();
  const { data: ent } = useEntitlements();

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
                className="absolute inset-y-2 start-0 w-[3px] rounded-e-full bg-emerald-400 group-data-[collapsible=icon]:inset-y-2"
              />
            ) : null}
            <Icon
              className={cn(
                'h-[17px] w-[17px] shrink-0 transition-colors',
                isActive
                  ? 'text-emerald-400'
                  : 'text-sidebar-foreground/50 group-hover/btn:text-sidebar-foreground/90',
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

      {/* Plan Usage Card, User Guide & Settings Footer */}
      <SidebarFooter>
        {ent ? (
          <Link
            href="/settings?tab=billing"
            onClick={closeMobile}
            className="mb-2 flex flex-col gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-xs text-sidebar-foreground transition-colors hover:border-white/[0.14] hover:bg-white/[0.06] group-data-[collapsible=icon]:hidden"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <CreditCard className="h-3.5 w-3.5 text-emerald-400" />
                <span>{tBill(`plans.${ent.effectivePlan}`)}</span>
              </span>
              {ent.status === SubscriptionStatus.TRIALING &&
              ent.daysRemainingInTrial !== null ? (
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 tabular-nums">
                  {tBill('sidebar.trialDays', {
                    days: ent.daysRemainingInTrial,
                  })}
                </span>
              ) : null}
            </div>

            {ent.limits.units !== null && ent.limits.units > 0 ? (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((ent.usage.units / ent.limits.units) * 100))}%`,
                  }}
                />
              </div>
            ) : null}

            <div className="flex items-center justify-between text-[11px] text-sidebar-foreground/65 tabular-nums">
              <span>
                {ent.limits.units !== null
                  ? tBill('sidebar.unitsUsage', {
                      used: ent.usage.units,
                      limit: ent.limits.units,
                    })
                  : tBill('sidebar.unitsUnlimited', { used: ent.usage.units })}
              </span>
              {ent.effectivePlan === PlanCode.FREE ||
              ent.status === SubscriptionStatus.TRIALING ? (
                <span className="font-semibold text-emerald-300">
                  {tBill('sidebar.managePlan')}
                </span>
              ) : null}
            </div>
          </Link>
        ) : null}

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
