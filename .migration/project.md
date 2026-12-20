# Whole-Project Migration Summary (`@pms/web`)

2026-12-20, whole-project Tailwind CSS v4 + shadcn v4 (`base-nova`) + Radix UI -> Base UI (`@base-ui/react@1.10.0`) migration on branch `feature/tailwind-v4-shadcn-base-ui`.

## Changed

### Tailwind CSS v4 & shadcn Configuration
- Upgraded `tailwindcss` (`^3.4.17` -> `^4.3.5`), added `@tailwindcss/postcss@^4.3.5` and `tw-animate-css@^1.5.0`, upgraded `tailwind-merge` (`^3.0.2` -> `^3.7.3`), and removed `tailwindcss-animate`, `autoprefixer`, and `apps/web/tailwind.config.ts`.
- Migrated `apps/web/postcss.config.mjs` to `@tailwindcss/postcss`.
- Migrated `apps/web/src/app/globals.css` to `@import "tailwindcss"`, `@import "tw-animate-css"`, `@custom-variant dark (&:is(.dark *))`, and `@theme inline` preserving all Eirady HSL color tokens, custom fonts, radii, and glassmorphic shadows; fixed `.glass-panel-interactive` `@apply` for Tailwind v4 compatibility.
- Updated `apps/web/components.json` to `"style": "base-nova"` and `"tailwind.config": ""` (keeping `"rtl": true`, `"rsc": true`, `"iconLibrary": "lucide"`).
- Updated Tailwind v3 renamed utilities across 47 files (`bg-gradient-to-*` -> `bg-linear-to-*`, `shadow-sm` -> `shadow-xs`, `rounded-sm` -> `rounded-xs`, `focus*:outline-none` -> `focus*:outline-hidden`, `w-[var(--sidebar-*)]` -> `w-(--sidebar-*)`).

### Dependency Swap & Primitives
- Installed `@base-ui/react@^1.10.0` and removed all 11 `@radix-ui/react-*` packages (`react-avatar`, `react-dialog`, `react-dropdown-menu`, `react-label`, `react-popover`, `react-select`, `react-separator`, `react-slot`, `react-switch`, `react-tabs`, `react-tooltip`), removing 41 lockfile packages.
- Wrapped `AppProviders` with `@base-ui/react/direction-provider` (`DirectionProvider`) for global RTL/LTR direction.
- Migrated all 12 Radix-backed UI wrappers in-place while preserving Eirady's custom glassmorphic and RTL styling: `label`, `separator`, `avatar`, `switch`, `tabs`, `button`, `dialog`, `popover`, `dropdown-menu`, `tooltip`, `select`, `sidebar`.
- Swept all consumer call sites (`asChild` -> `render` + `nativeButton={false}`, nested triggers, `DropdownMenuGroup` wrapping `DropdownMenuLabel`, 37 `<Select>` call sites with `items` + null-safe `onValueChange` + `dir` cleanup).
- Derived remaining Radix count: **0 wrappers remain on Radix**.

## Left alone

- `sonner` (toast notifications): not Radix; intentionally untouched.
- `react-day-picker` (`apps/web/src/components/ui/calendar.tsx`): not Radix; intentionally untouched (only Tailwind v4 utility renames applied).
- `recharts` (`apps/web/src/components/dashboard/financial-charts.tsx`): not Radix; intentionally untouched.
- Pure HTML/Tailwind UI wrappers (`badge`, `card`, `input`, `input-group`, `skeleton`, `table`, `textarea`): no Radix imports.

## Behavior changes

- `Tabs`: Base UI defaults to manual keyboard activation (arrows move focus; Enter/Space activates).
- `DropdownMenuRadioItem` (`ThemeToggle`): Base UI defaults `closeOnClick` to `false`.
- `Separator`: Base UI separator is always semantic (`decorative` prop dropped).
- `Popover`: `PopoverAnchor` dropped (unused); modal popovers include `sr-only` `PopoverClose`.

## Verify by hand

- Run `pnpm --filter @pms/web typecheck`, `pnpm --filter @pms/web lint`, `pnpm --filter @pms/web build`, and `pnpm dlx shadcn@latest info --json` in `apps/web`.
- Smoke-test in Chrome across Arabic (RTL) & English (LTR) and Light & Dark modes: glass surfaces, dialogs, dropdown menus, popovers/date picker, select dropdowns (localized labels), tooltips, tabs, switches, and sidebar collapse/mobile drawer.
