'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Slot } from '@radix-ui/react-slot';
import { PanelLeft, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

const SIDEBAR_STORAGE_KEY = 'eirady:sidebar-open';
const SIDEBAR_KEYBOARD_SHORTCUT = 'b';
const SIDEBAR_WIDTH = '16rem';
const SIDEBAR_WIDTH_ICON = '4.25rem';

type SidebarContextValue = {
  state: 'expanded' | 'collapsed';
  open: boolean;
  setOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  isMobile: boolean;
  toggleSidebar: () => void;
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

export function useSidebar(): SidebarContextValue {
  const ctx = React.useContext(SidebarContext);
  if (!ctx) {
    throw new Error('useSidebar must be used within a SidebarProvider.');
  }
  return ctx;
}

export interface SidebarProviderProps
  extends React.ComponentPropsWithoutRef<'div'> {
  defaultOpen?: boolean;
}

export const SidebarProvider = React.forwardRef<
  HTMLDivElement,
  SidebarProviderProps
>(({ defaultOpen = true, className, style, children, ...props }, ref) => {
  const [open, setOpenState] = React.useState<boolean>(defaultOpen);
  const [openMobile, setOpenMobile] = React.useState(false);
  const [isMobile, setIsMobile] = React.useState(false);

  // Hydrate persisted desktop sidebar preference after mount
  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === 'true' || saved === 'false') {
        setOpenState(saved === 'true');
      }
    } catch {
      // ignore storage access issues
    }
  }, []);

  // Track lg breakpoint (< 1024px = mobile drawer)
  React.useEffect(() => {
    const mql = window.matchMedia('(max-width: 1023px)');
    const onChange = () => setIsMobile(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const setOpen = React.useCallback(
    (value: boolean | ((prev: boolean) => boolean)) => {
      setOpenState((prev) => {
        const next = typeof value === 'function' ? value(prev) : value;
        try {
          window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
        } catch {
          // ignore storage access issues
        }
        return next;
      });
    },
    [],
  );

  const toggleSidebar = React.useCallback(() => {
    if (isMobile) {
      setOpenMobile((prev) => !prev);
    } else {
      setOpen((prev) => !prev);
    }
  }, [isMobile, setOpen]);

  // Keyboard shortcut: Ctrl+B / Cmd+B
  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() === SIDEBAR_KEYBOARD_SHORTCUT &&
        (event.metaKey || event.ctrlKey)
      ) {
        event.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleSidebar]);

  const state: 'expanded' | 'collapsed' = open ? 'expanded' : 'collapsed';

  const contextValue = React.useMemo<SidebarContextValue>(
    () => ({
      state,
      open,
      setOpen,
      openMobile,
      setOpenMobile,
      isMobile,
      toggleSidebar,
    }),
    [state, open, setOpen, openMobile, isMobile, toggleSidebar],
  );

  return (
    <SidebarContext.Provider value={contextValue}>
      <TooltipProvider delayDuration={0}>
        <div
          ref={ref}
          style={
            {
              '--sidebar-width': SIDEBAR_WIDTH,
              '--sidebar-width-icon': SIDEBAR_WIDTH_ICON,
              ...style,
            } as React.CSSProperties
          }
          className={cn(
            'group/sidebar-wrapper flex h-dvh w-full overflow-hidden bg-transparent print:block print:h-auto print:min-h-0 print:overflow-visible print:bg-white',
            className,
          )}
          {...props}
        >
          {children}
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  );
});
SidebarProvider.displayName = 'SidebarProvider';

export interface SidebarProps extends React.ComponentPropsWithoutRef<'div'> {
  collapsible?: 'icon' | 'none';
}

export const Sidebar = React.forwardRef<HTMLDivElement, SidebarProps>(
  ({ collapsible = 'icon', className, children, ...props }, ref) => {
    const { isMobile, state, openMobile, setOpenMobile } = useSidebar();
    const tNav = useTranslations('nav');

    if (isMobile) {
      return (
        <DialogPrimitive.Root open={openMobile} onOpenChange={setOpenMobile}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 print:hidden" />
            <DialogPrimitive.Content
              aria-describedby={undefined}
              className={cn(
                'glass-sidebar fixed inset-y-0 start-0 z-50 flex h-dvh w-[17.5rem] max-w-[85vw] flex-col border-e border-white/10 text-sidebar-foreground shadow-2xl outline-none duration-200',
                'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
                'ltr:data-[state=open]:slide-in-from-left ltr:data-[state=closed]:slide-out-to-left rtl:data-[state=open]:slide-in-from-right rtl:data-[state=closed]:slide-out-to-right',
                'print:hidden',
              )}
            >
              <DialogPrimitive.Title className="sr-only">
                {tNav('toggleSidebar')}
              </DialogPrimitive.Title>
              <DialogPrimitive.Close
                aria-label={tNav('toggleSidebar')}
                className="absolute end-3 top-4 z-10 rounded-md p-1.5 text-sidebar-foreground/65 transition-colors hover:bg-sidebar-accent hover:text-white focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
              <div className="flex h-full w-full flex-col [&_[data-sidebar=header]]:pe-12">
                {children}
              </div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>
      );
    }

    const activeCollapsible = state === 'collapsed' ? collapsible : '';

    return (
      <div
        ref={ref}
        className="group peer hidden shrink-0 text-sidebar-foreground lg:block print:hidden"
        data-state={state}
        data-collapsible={activeCollapsible}
      >
        {/* Layout spacer matching sidebar width */}
        <div
          className={cn(
            'relative h-full w-[var(--sidebar-width)] bg-transparent transition-[width] duration-200 ease-linear',
            'group-data-[collapsible=icon]:w-[var(--sidebar-width-icon)]',
          )}
        />

        {/* Fixed desktop sidebar */}
        <aside
          className={cn(
            'glass-sidebar fixed inset-y-0 start-0 z-40 flex h-dvh w-[var(--sidebar-width)] flex-col border-e border-white/[0.08] text-sidebar-foreground transition-[width] duration-200 ease-linear',
            'group-data-[collapsible=icon]:w-[var(--sidebar-width-icon)]',
            className,
          )}
          {...props}
        >
          {children}
        </aside>
      </div>
    );
  },
);
Sidebar.displayName = 'Sidebar';

export const SidebarTrigger = React.forwardRef<
  React.ComponentRef<typeof Button>,
  React.ComponentPropsWithoutRef<typeof Button>
>(({ className, onClick, ...props }, ref) => {
  const { toggleSidebar } = useSidebar();
  const tNav = useTranslations('nav');

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          ref={ref}
          type="button"
          data-sidebar="trigger"
          variant="ghost"
          size="icon"
          aria-label={tNav('toggleSidebar')}
          className={cn(
            'h-9 w-9 text-muted-foreground hover:text-foreground',
            className,
          )}
          onClick={(event) => {
            onClick?.(event);
            toggleSidebar();
          }}
          {...props}
        >
          <PanelLeft className="h-5 w-5 rtl:scale-x-[-1]" />
          <span className="sr-only">{tNav('toggleSidebar')}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tNav('toggleSidebar')}</TooltipContent>
    </Tooltip>
  );
});
SidebarTrigger.displayName = 'SidebarTrigger';

export const SidebarRail = React.forwardRef<
  HTMLButtonElement,
  React.ComponentPropsWithoutRef<'button'>
>(({ className, ...props }, ref) => {
  const { toggleSidebar } = useSidebar();
  const tNav = useTranslations('nav');

  return (
    <button
      ref={ref}
      type="button"
      data-sidebar="rail"
      aria-label={tNav('toggleSidebar')}
      title={tNav('toggleSidebar')}
      tabIndex={-1}
      onClick={toggleSidebar}
      className={cn(
        'absolute inset-y-0 -end-1.5 z-20 hidden w-3 cursor-ew-resize transition-colors after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] hover:after:bg-emerald-400/70 lg:flex',
        className,
      )}
      {...props}
    />
  );
});
SidebarRail.displayName = 'SidebarRail';

export const SidebarInset = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-transparent print:block print:h-auto print:min-h-0 print:overflow-visible print:bg-white',
      className,
    )}
    {...props}
  />
));
SidebarInset.displayName = 'SidebarInset';

export const SidebarHeader = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-sidebar="header"
    className={cn(
      'flex h-16 shrink-0 items-center border-b border-white/[0.08] px-4 transition-[padding] duration-200',
      'group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2',
      className,
    )}
    {...props}
  />
));
SidebarHeader.displayName = 'SidebarHeader';

export const SidebarFooter = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-sidebar="footer"
    className={cn(
      'shrink-0 border-t border-white/[0.08] p-3 transition-[padding] duration-200',
      'group-data-[collapsible=icon]:px-2',
      className,
    )}
    {...props}
  />
));
SidebarFooter.displayName = 'SidebarFooter';

export const SidebarContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-sidebar="content"
    className={cn(
      'no-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overflow-x-hidden px-3 py-4 transition-[padding] duration-200',
      'group-data-[collapsible=icon]:px-2',
      className,
    )}
    {...props}
  />
));
SidebarContent.displayName = 'SidebarContent';

export const SidebarSeparator = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    role="separator"
    data-sidebar="separator"
    className={cn('mx-1 h-px bg-white/[0.08]', className)}
    {...props}
  />
));
SidebarSeparator.displayName = 'SidebarSeparator';

export const SidebarGroup = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-sidebar="group"
    className={cn('flex w-full min-w-0 flex-col gap-1', className)}
    {...props}
  />
));
SidebarGroup.displayName = 'SidebarGroup';

export const SidebarGroupLabel = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-sidebar="group-label"
    className={cn(
      'flex h-7 shrink-0 items-center px-2.5 text-[11px] font-medium text-sidebar-foreground/50 transition-[margin,opacity,height] duration-200 ease-linear',
      'group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:h-0 group-data-[collapsible=icon]:overflow-hidden group-data-[collapsible=icon]:opacity-0',
      className,
    )}
    {...props}
  />
));
SidebarGroupLabel.displayName = 'SidebarGroupLabel';

export const SidebarGroupContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    data-sidebar="group-content"
    className={cn('w-full text-sm', className)}
    {...props}
  />
));
SidebarGroupContent.displayName = 'SidebarGroupContent';

export const SidebarMenu = React.forwardRef<
  HTMLUListElement,
  React.ComponentPropsWithoutRef<'ul'>
>(({ className, ...props }, ref) => (
  <ul
    ref={ref}
    data-sidebar="menu"
    className={cn('flex w-full min-w-0 flex-col gap-1', className)}
    {...props}
  />
));
SidebarMenu.displayName = 'SidebarMenu';

export const SidebarMenuItem = React.forwardRef<
  HTMLLIElement,
  React.ComponentPropsWithoutRef<'li'>
>(({ className, ...props }, ref) => (
  <li
    ref={ref}
    data-sidebar="menu-item"
    className={cn('group/menu-item relative', className)}
    {...props}
  />
));
SidebarMenuItem.displayName = 'SidebarMenuItem';

export interface SidebarMenuButtonProps
  extends React.ComponentPropsWithoutRef<'button'> {
  asChild?: boolean;
  isActive?: boolean;
  tooltip?: string;
}

export const SidebarMenuButton = React.forwardRef<
  HTMLButtonElement,
  SidebarMenuButtonProps
>(
  (
    { asChild = false, isActive = false, tooltip, className, ...props },
    ref,
  ) => {
    const Comp = asChild ? Slot : 'button';
    const { isMobile, state } = useSidebar();
    const locale = useLocale();
    const tooltipSide = locale === 'ar' ? 'left' : 'right';

    const button = (
      <Comp
        ref={ref}
        data-sidebar="menu-button"
        data-active={isActive}
        className={cn(
          'group/btn relative flex h-10 w-full items-center gap-3 overflow-hidden rounded-xl px-3 text-sm font-medium outline-none transition-all duration-150',
          'focus-visible:ring-2 focus-visible:ring-ring',
          isActive
            ? 'bg-gradient-to-r rtl:bg-gradient-to-l from-emerald-400/20 via-emerald-400/10 to-white/[0.03] text-white ring-1 ring-inset ring-emerald-400/30 shadow-[0_4px_16px_-4px_rgba(16,185,129,0.28),inset_0_1px_0_0_rgba(255,255,255,0.12)]'
            : 'text-sidebar-foreground/75 hover:bg-white/[0.06] hover:text-white',
          'group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:h-10 group-data-[collapsible=icon]:w-10 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0',
          className,
        )}
        {...props}
      />
    );

    if (!tooltip) {
      return button;
    }

    return (
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent
          side={tooltipSide}
          align="center"
          sideOffset={10}
          hidden={state !== 'collapsed' || isMobile}
          className="font-medium"
        >
          {tooltip}
        </TooltipContent>
      </Tooltip>
    );
  },
);
SidebarMenuButton.displayName = 'SidebarMenuButton';

export const SidebarMenuBadge = React.forwardRef<
  HTMLSpanElement,
  React.ComponentPropsWithoutRef<'span'>
>(({ className, ...props }, ref) => (
  <span
    ref={ref}
    data-sidebar="menu-badge"
    className={cn(
      'ms-auto shrink-0 rounded-md border border-sidebar-border bg-sidebar/70 px-1.5 py-0.5 text-[10px] font-medium text-sidebar-foreground/65',
      'group-data-[collapsible=icon]:hidden',
      className,
    )}
    {...props}
  />
));
SidebarMenuBadge.displayName = 'SidebarMenuBadge';
