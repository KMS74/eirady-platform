# label

2026-12-20, transformation engine (native HTML replacement for legacy `new-york` customized wrapper), migrated cleanly.

## Changed

- `apps/web/src/components/ui/label.tsx`: replaced `@radix-ui/react-label` with native `<label data-slot="label">`; added `select-none` to preserve Radix double-click selection prevention while keeping existing classes.
- Leftover scan (`@radix-ui|radix-ui|IconPlaceholder`): clean (0 matches).

## Left alone

- None.

## Behavior changes

None.

## Verify by hand

- Click any form label (e.g. Login, Create Lease, Record Expense) and confirm focus moves to the associated input and double-clicking does not select label text.
