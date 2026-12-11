'use client';

import type { SupportedLocale } from '@pms/shared';
import { LogOut, Menu, UserCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  useCurrentUser,
  useLogout,
  useUpdateProfile,
} from '@/features/auth/hooks';
import { LocaleSwitcher } from './locale-switcher';

export function TopHeader({
  onOpenMobileNav,
}: {
  onOpenMobileNav: () => void;
}) {
  const tNav = useTranslations('nav');
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogout();
  const updateProfileMutation = useUpdateProfile();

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
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <LocaleSwitcher onLocaleSelected={handlePersistLocale} />

        {user ? (
          <div className="hidden items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium sm:flex">
            <UserCircle2 className="h-4 w-4 text-muted-foreground" />
            <span>{user.fullName}</span>
          </div>
        ) : null}

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={logoutMutation.isPending}
          onClick={handleLogout}
          className="text-muted-foreground hover:text-destructive"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">{tNav('logout')}</span>
        </Button>
      </div>
    </header>
  );
}
