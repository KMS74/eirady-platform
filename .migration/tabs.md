# tabs

2026-12-20, transformation engine (legacy `new-york` customized wrapper), migrated cleanly.

## Changed

- `apps/web/src/components/ui/tabs.tsx`: replaced `@radix-ui/react-tabs` with `@base-ui/react/tabs` (`Root`, `List`, `Tab`, `Panel`); removed per-component `dir` wrapper (now provided globally by `DirectionProvider`); rewrote `data-[state=active]` to `data-active` and added `aria-disabled:*` styling.
- `apps/web/src/app/(dashboard)/leases/[id]/page.tsx`: removed per-component `dir={dir}` and unused local `dir` variable.
- Leftover scan (`@radix-ui|radix-ui|IconPlaceholder`): clean (0 matches).

## Left alone

- Custom segmented tablists in `notification-center.tsx` and `reports-workspace.tsx` (plain HTML buttons, not Radix).

## Behavior changes

- Base UI `Tabs` defaults to **manual activation** (Left/Right arrow keys move focus; Enter/Space activates the focused tab), whereas Radix defaulted to automatic activation on focus. Flagged per migration rules (not silently patched with `activateOnFocus`).

## Verify by hand

- Open `/settings` and `/leases/[id]`, switch tabs by click and keyboard (arrows + Enter/Space), and confirm active tab styling in Light/Dark and RTL/LTR.
