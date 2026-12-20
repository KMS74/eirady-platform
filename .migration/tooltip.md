# tooltip

2026-12-20, transformation engine (legacy `new-york` customized wrapper), migrated cleanly.

## Changed

- `apps/web/src/components/ui/tooltip.tsx`: replaced `@radix-ui/react-tooltip` with `@base-ui/react/tooltip` (`Portal > Positioner > Popup`); forwarded `side`, `sideOffset`, `align`, `alignOffset` onto `Positioner`; migrated animations to `data-starting-style` / `data-ending-style`.
- `apps/web/src/components/providers/app-providers.tsx`: replaced `@radix-ui/react-tooltip` `TooltipPrimitive.Provider delayDuration={250}` with `@base-ui/react/tooltip` `TooltipPrimitive.Provider delay={250}`.
- Migrated all 46 `TooltipTrigger asChild` and `TooltipProvider delayDuration` call sites across 17 files (`dashboard`, `expenses`, `leases/[id]`, `leases`, `payments`, `properties/[id]`, `properties`, `rent-schedules`, `tenants`, `units/[id]`, `units`, `notification-center`, `theme-toggle`, `date-picker`, `file-attachment-field`, `sidebar`, `notification-item`, `duplicate-unit-dialog`) to Base UI `render` and `delay`.
- Leftover scan (`@radix-ui|radix-ui|IconPlaceholder|asChild`): clean (0 matches).

## Left alone

- None.

## Behavior changes

- Base UI `Tooltip.Provider` `timeout` defaults to `400ms` (vs Radix `skipDelayDuration` `300ms`).

## Verify by hand

- Hover and keyboard-focus dashboard KPI info tooltips, table row icon buttons, `NotificationCenter` bell (nested tooltip + popover), `ThemeToggle` (nested tooltip + dropdown), and collapsed `Sidebar` icons in both RTL and LTR.
