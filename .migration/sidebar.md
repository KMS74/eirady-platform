# sidebar

2026-12-20, transformation engine (legacy `new-york` customized wrapper), migrated cleanly.

## Changed

- `apps/web/src/components/ui/sidebar.tsx`: replaced `@radix-ui/react-dialog` with `@base-ui/react/dialog` (`Backdrop` + `Popup` with RTL/LTR `data-starting-style` / `data-ending-style` slide transitions) for the mobile drawer; replaced `@radix-ui/react-slot` (`Slot` + `asChild`) in `SidebarMenuButton` with `useRender` + `mergeProps` from `@base-ui/react/use-render` and `@base-ui/react/merge-props`; updated internal `TooltipProvider delay={0}` and `TooltipTrigger render={...}`.
- `apps/web/src/components/layout/app-sidebar.tsx`: migrated `<SidebarMenuButton asChild ...><Link ...>` to `<SidebarMenuButton render={<Link ... />} ...>`.
- Leftover scan (`@radix-ui|radix-ui|IconPlaceholder|asChild`): clean (0 matches).

## Left alone

- Desktop sidebar collapse state, `localStorage` persistence (`eirady:sidebar-open`), and `Ctrl/Cmd+B` shortcut logic.

## Behavior changes

None.

## Verify by hand

- Desktop: toggle collapse/expand via header button, rail, and `Ctrl+B`; hover collapsed nav icons to confirm tooltips appear on the left in Arabic (RTL) and right in English (LTR).
- Mobile (`< 1024px`): open/close mobile drawer, verify slide-in from the start edge in both RTL and LTR, verify clicking a link closes the drawer, and verify Escape/backdrop dismissal.
