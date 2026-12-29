'use client';

import type { SupportedLocale } from '@eirady/shared';
import { ChevronDown, Home, LogOut, Settings } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import {
  useCurrentUser,
  useLogout,
  useUpdateProfile,
} from '@/features/auth/hooks';
import { LocaleSwitcher } from './locale-switcher';
import { NotificationCenter } from './notification-center';
import { ThemeToggle } from './theme-toggle';

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'U';
  }
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2);
  }
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`;
}

function resolveNavKey(
  pathname: string,
):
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
  | 'billing'
  | 'notifications'
  | 'settings' {
  if (pathname.startsWith('/properties')) return 'properties';
  if (pathname.startsWith('/units')) return 'units';
  if (pathname.startsWith('/tenants')) return 'tenants';
  if (pathname.startsWith('/leases')) return 'leases';
  if (pathname.startsWith('/rent-schedules')) return 'rentSchedules';
  if (pathname.startsWith('/maintenance')) return 'maintenance';
  if (pathname.startsWith('/payments')) return 'payments';
  if (pathname.startsWith('/expenses')) return 'expenses';
  if (pathname.startsWith('/reports')) return 'reports';
  if (pathname.startsWith('/billing')) return 'billing';
  if (pathname.startsWith('/notifications')) return 'notifications';
  if (pathname.startsWith('/settings')) return 'settings';
  return 'dashboard';
}

export function TopHeader() {
  const pathname = usePathname();
  const tNav = useTranslations('nav');
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogout();
  const updateProfileMutation = useUpdateProfile();

  const currentSection = tNav(resolveNavKey(pathname));

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    router.replace('/login');
    router.refresh();
  };

  const handlePersistLocale = (nextLocale: SupportedLocale) => {
    if (user) {
      updateProfileMutation.mutate({ preferredLanguage: nextLocale });
    }
  };

  return (
    <header className="glass-bar relative z-30 flex h-14 shrink-0 items-center justify-between gap-2 px-3 sm:h-16 sm:px-6 lg:px-8 print:hidden">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <SidebarTrigger className="-ms-1 shrink-0" />
        <Separator
          orientation="vertical"
          className="hidden h-5 shrink-0 opacity-60 sm:block"
        />
        <h1 className="truncate font-display text-[15px] font-semibold tracking-tight text-foreground">
          {currentSection}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <div className="flex items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-0.5 dark:bg-white/[0.03]">
          <NotificationCenter />
          <ThemeToggle />
          <LocaleSwitcher onLocaleSelected={handlePersistLocale} />
        </div>

        {user ? (
          <>
            <Separator
              orientation="vertical"
              className="mx-0.5 hidden h-5 opacity-60 sm:block"
            />
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-9 gap-2 rounded-xl border border-border/70 bg-card/70 px-2 hover:border-border hover:bg-muted/60 sm:px-2.5 dark:bg-white/[0.03] dark:hover:bg-white/[0.07]"
                  />
                }
              >
                <Avatar className="h-6 w-6 ring-1 ring-brand/25">
                  <AvatarFallback className="bg-brand/15 text-[11px] font-semibold text-brand">
                    {getInitials(user.fullName)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-[130px] truncate text-xs font-medium text-foreground sm:inline">
                  {user.fullName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-0.5">
                      <p className="text-sm font-semibold text-foreground">
                        {user.fullName}
                      </p>
                      <p
                        className="truncate text-xs text-muted-foreground"
                        dir="ltr"
                      >
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem render={<Link href="/" />}>
                  <Home className="h-4 w-4 text-muted-foreground" />
                  <span>{tNav('backToHome')}</span>
                </DropdownMenuItem>
                <DropdownMenuItem render={<Link href="/settings" />}>
                  <Settings className="h-4 w-4 text-muted-foreground" />
                  <span>{tNav('settings')}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void handleLogout()}
                  disabled={logoutMutation.isPending}
                  className="text-destructive focus:text-destructive data-highlighted:text-destructive"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{tNav('logout')}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : null}
      </div>
    </header>
  );
}
