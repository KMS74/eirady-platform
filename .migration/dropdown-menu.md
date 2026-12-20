# dropdown-menu

2026-12-20, transformation engine (legacy `new-york` customized wrapper), migrated cleanly.

## Changed

- `apps/web/src/components/ui/dropdown-menu.tsx`: replaced `@radix-ui/react-dropdown-menu` with `@base-ui/react/menu` (`Portal > Positioner > Popup`, `Label` -> `GroupLabel`, `ItemIndicator` -> `RadioItemIndicator`, `Sub` -> `SubmenuRoot`, `SubTrigger` -> `SubmenuTrigger`); removed per-component `dir` wrapper (handled by `DirectionProvider`); forwarded `align`, `alignOffset`, `side`, `sideOffset`, `collisionPadding` to `Positioner`; rewrote `--radix-dropdown-menu-content-available-height` -> `--available-height`, `data-[state=open]` -> `data-popup-open`, and added `data-highlighted` item hover/keyboard styles.
- `apps/web/src/components/layout/top-header.tsx`: wrapped `DropdownMenuLabel` in `DropdownMenuGroup`; migrated `DropdownMenuTrigger asChild` and `DropdownMenuItem asChild` -> `render`.
- `apps/web/src/components/layout/theme-toggle.tsx`: wrapped `DropdownMenuLabel` in `DropdownMenuGroup`; migrated `DropdownMenuTrigger asChild` -> `render` (composed with `TooltipTrigger`).
- Leftover scan (`@radix-ui|radix-ui|IconPlaceholder|asChild`): clean (0 matches).

## Left alone

- None.

## Behavior changes

- Base UI `Menu.RadioItem` defaults `closeOnClick` to `false` (Radix closed the menu on radio selection). Consequently, selecting Light/Dark/System in `ThemeToggle` keeps the menu open until dismissed. Flagged per migration rules (not silently patched).
- Base UI `Menu.Root` defaults `loopFocus` to `true` (keyboard arrow navigation wraps around).

## Verify by hand

- Open `ThemeToggle` and `TopHeader` user menu; verify keyboard Up/Down/Enter/Escape navigation, check mark indicator on active theme, Settings navigation link, Logout action, and RTL end-alignment.
