'use client';

import type { SupportedLocale } from '@pms/shared';
import { ChevronDown, LogOut, Menu, Settings } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  useCurrentUser,
  useLogout,
  useUpdateProfile,
} from '@/features/auth/hooks';
import { LocaleSwitcher } from './locale-switcher';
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
  | 'payments'
  | 'expenses'
  | 'reports'
  | 'settings' {
  if (pathname.startsWith('/properties')) return 'properties';
  if (pathname.startsWith('/units')) return 'units';
  if (pathname.startsWith('/tenants')) return 'tenants';
  if (pathname.startsWith('/leases')) return 'leases';
  if (pathname.startsWith('/rent-schedules')) return 'rentSchedules';
  if (pathname.startsWith('/payments')) return 'payments';
  if (pathname.startsWith('/expenses')) return 'expenses';
  if (pathname.startsWith('/reports')) return 'reports';
  if (pathname.startsWith('/settings')) return 'settings';
  return 'dashboard';
}

export function TopHeader({
  onOpenMobileNav,
}: {
  onOpenMobileNav: () => void;
}) {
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
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8 print:hidden">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenMobileNav}
          className="h-9 w-9 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <span className="font-display text-sm font-semibold text-foreground/90">
          {currentSection}
        </span>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        <ThemeToggle />
        <LocaleSwitcher onLocaleSelected={handlePersistLocale} />

        {user ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="h-9 gap-2 rounded-lg px-2 sm:px-2.5"
              >
                <Avatar className="h-6 w-6">
                  <AvatarFallback className="text-[11px]">
                    {getInitials(user.fullName)}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-[130px] truncate text-xs font-medium sm:inline">
                  {user.fullName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-0.5">
                  <p className="text-sm font-semibold text-foreground">
                    {user.fullName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground" dir="ltr">
                    {user.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/settings">
                  <Settings className="h-4 w-4 text-muted-foreground" />
                  <span>{tNav('settings')}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => void handleLogout()}
                disabled={logoutMutation.isPending}
                className="text-destructive focus:text-destructive"
              >
                <LogOut className="h-4 w-4" />
                <span>{tNav('logout')}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </header>
  );
}
