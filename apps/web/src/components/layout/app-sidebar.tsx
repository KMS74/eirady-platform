'use client';

import * as React from 'react';
import { PlanCode, SubscriptionStatus } from '@eirady/shared';
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Building2,
  CalendarClock,
  ChevronRight,
  CreditCard,
  Crown,
  DoorOpen,
  FileSignature,
  Home,
  LayoutDashboard,
  Receipt,
  Settings,
  Sparkles,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandLogoMark } from '@/components/brand/brand-logo';
import { EIRADY_SPRING } from '@/components/motion/motion-primitives';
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
    | 'maintenance'
    | 'payments'
    | 'expenses'
    | 'reports'
    | 'userGuide'
    | 'backToHome'
    | 'settings';
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  matchPrefixes?: readonly string[];
  externalCue?: boolean;
}

const CORE_NAV: readonly NavItem[] = [
  { href: '/dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
  { href: '/properties', labelKey: 'properties', icon: Building2 },
  { href: '/units', labelKey: 'units', icon: DoorOpen },
  { href: '/tenants', labelKey: 'tenants', icon: Users },
  { href: '/leases', labelKey: 'leases', icon: FileSignature },
  { href: '/rent-schedules', labelKey: 'rentSchedules', icon: CalendarClock },
  { href: '/maintenance', labelKey: 'maintenance', icon: Wrench },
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

  const closeMobile = React.useCallback(
    () => setOpenMobile(false),
    [setOpenMobile],
  );

  // Always close the mobile drawer on any route transition for consistent navigation
  React.useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  const isRouteActive = (item: NavItem) => {
    if (item.href === '/') {
      return pathname === '/';
    }
    if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
      return true;
    }
    return Boolean(
      item.matchPrefixes?.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
      ),
    );
  };

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = isRouteActive(item);
    const label = tNav(item.labelKey);

    return (
      <SidebarMenuItem key={item.href}>
        <SidebarMenuButton
          render={<Link href={item.href} onClick={closeMobile} />}
          isActive={isActive}
          tooltip={label}
        >
          {isActive ? (
            <motion.span
              layoutId="sidebar-active-indicator"
              transition={EIRADY_SPRING}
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
          ) : item.externalCue ? (
            <ArrowUpRight
              aria-hidden
              className="ms-auto h-3.5 w-3.5 shrink-0 text-sidebar-foreground/35 transition-colors group-hover/btn:text-sidebar-foreground/75 group-data-[collapsible=icon]:hidden rtl:-scale-x-100"
            />
          ) : null}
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
        {ent ? (() => {
          const isTrialing =
            ent.status === SubscriptionStatus.TRIALING &&
            ent.daysRemainingInTrial !== null &&
            ent.daysRemainingInTrial > 0;
          const showUpgradeCta =
            ent.effectivePlan === PlanCode.FREE || isTrialing;
          const hasUnitLimit =
            ent.limits.units !== null && ent.limits.units > 0;
          const usagePercent = hasUnitLimit
            ? Math.min(
                100,
                Math.round((ent.usage.units / ent.limits.units!) * 100),
              )
            : 0;
          const barColor =
            usagePercent >= 100
              ? 'bg-rose-400'
              : usagePercent >= 80
                ? 'bg-amber-400'
                : 'bg-emerald-400';
          const PlanIcon =
            ent.effectivePlan === PlanCode.PRO
              ? Crown
              : isTrialing
                ? Sparkles
                : CreditCard;

          const planTooltip = hasUnitLimit
            ? `${tBill(`plans.${ent.effectivePlan}`)} • ${usagePercent}%`
            : tBill(`plans.${ent.effectivePlan}`);

          return (
            <>
              {/* Expanded Plan Usage Card */}
              <Link
                href="/settings?tab=billing"
                onClick={closeMobile}
                className="group/plan mb-2.5 flex flex-col gap-2.5 rounded-xl border border-white/[0.09] bg-linear-to-b from-white/[0.055] to-white/[0.02] p-3 text-xs text-sidebar-foreground transition-all hover:border-emerald-400/30 hover:from-white/[0.075] hover:to-white/[0.03] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring group-data-[collapsible=icon]:hidden"
              >
                {/* Plan Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/20">
                      <PlanIcon className="h-3.5 w-3.5" />
                    </span>
                    <span className="truncate font-display text-[13px] font-semibold text-white">
                      {tBill(`plans.${ent.effectivePlan}`)}
                    </span>
                  </div>

                  {isTrialing ? (
                    <span className="shrink-0 rounded-full border border-emerald-400/25 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 tabular-nums">
                      {tBill('sidebar.trialDays', {
                        days: ent.daysRemainingInTrial!,
                      })}
                    </span>
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-sidebar-foreground/40 transition-transform group-hover/plan:translate-x-0.5 group-hover/plan:text-white rtl:rotate-180 rtl:group-hover/plan:-translate-x-0.5" />
                  )}
                </div>

                {/* Usage Section */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                    <span className="text-sidebar-foreground/70">
                      {ent.limits.units !== null
                        ? tBill('sidebar.unitsUsage', {
                            used: ent.usage.units,
                            limit: ent.limits.units,
                          })
                        : tBill('sidebar.unitsUnlimited', {
                            used: ent.usage.units,
                          })}
                    </span>
                    {hasUnitLimit ? (
                      <span
                        className={cn(
                          'font-semibold',
                          usagePercent >= 100
                            ? 'text-rose-300'
                            : usagePercent >= 80
                              ? 'text-amber-300'
                              : 'text-sidebar-foreground/85',
                        )}
                      >
                        {usagePercent}%
                      </span>
                    ) : null}
                  </div>

                  {hasUnitLimit ? (
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-300',
                          barColor,
                        )}
                        style={{ width: `${usagePercent}%` }}
                      />
                    </div>
                  ) : null}
                </div>

                {/* Dedicated Upgrade / Manage Action Strip */}
                {showUpgradeCta ? (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-400/20 bg-emerald-500/12 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 transition-colors group-hover/plan:border-emerald-400/35 group-hover/plan:bg-emerald-500/20">
                    <span className="truncate">
                      {tBill('sidebar.managePlan')}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover/plan:translate-x-0.5 rtl:rotate-180 rtl:group-hover/plan:-translate-x-0.5" />
                  </div>
                ) : null}
              </Link>

              {/* Collapsed Icon-Mode Plan Access Button */}
              <SidebarMenu className="mb-1 hidden group-data-[collapsible=icon]:flex">
                <SidebarMenuItem>
                  <SidebarMenuButton
                    render={
                      <Link
                        href="/settings?tab=billing"
                        onClick={closeMobile}
                      />
                    }
                    tooltip={planTooltip}
                    className="relative"
                  >
                    <PlanIcon className="h-[17px] w-[17px] shrink-0 text-emerald-400" />
                    <span
                      aria-hidden
                      className={cn(
                        'absolute end-1.5 top-1.5 h-2 w-2 rounded-full ring-2 ring-[#0e141b]',
                        barColor,
                      )}
                    />
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </>
          );
        })() : null}

        <SidebarMenu>
          {renderNavItem({
            href: '/',
            labelKey: 'backToHome',
            icon: Home,
            externalCue: true,
          })}
          {renderNavItem({
            href: '/guide',
            labelKey: 'userGuide',
            icon: BookOpen,
            externalCue: true,
          })}
          {renderNavItem({
            href: '/settings',
            labelKey: 'settings',
            icon: Settings,
            matchPrefixes: ['/billing'],
          })}
        </SidebarMenu>
      </SidebarFooter>

      {/* Interactive Edge Rail */}
      <SidebarRail />
    </Sidebar>
  );
}
