# separator

2026-12-20, transformation engine (legacy `new-york` customized wrapper), migrated cleanly.

## Changed

- `apps/web/src/components/ui/separator.tsx`: replaced `@radix-ui/react-separator` with callable `Separator` from `@base-ui/react/separator`; dropped Radix-only `decorative` prop.
- Leftover scan (`@radix-ui|radix-ui|IconPlaceholder`): clean (0 matches).

## Left alone

- `apps/web/src/components/ui/sidebar.tsx` `SidebarSeparator` (plain `div` with `role="separator"`, not Radix).

## Behavior changes

- Base UI `Separator` is always semantic (`role="separator"`) since `decorative` does not exist in Base UI.

## Verify by hand

- Check vertical separators in `TopHeader` and horizontal separators in dialogs/settings in both Arabic RTL and English LTR.
