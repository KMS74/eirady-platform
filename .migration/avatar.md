# avatar

2026-12-20, transformation engine (legacy `new-york` customized wrapper), migrated cleanly.

## Changed

- `apps/web/src/components/ui/avatar.tsx`: replaced `@radix-ui/react-avatar` with `@base-ui/react/avatar` (`Avatar.Root`, `Avatar.Fallback`, and added `AvatarImage` export) preserving Eirady's `bg-brand-subtle` / `text-brand` styling.
- Leftover scan (`@radix-ui|radix-ui|IconPlaceholder`): clean (0 matches).

## Left alone

- None.

## Behavior changes

None.

## Verify by hand

- Inspect user initials avatar in `TopHeader` in Light and Dark themes.
