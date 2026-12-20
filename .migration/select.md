# select

2026-12-20, transformation engine (legacy `new-york` customized wrapper), migrated cleanly.

## Changed

- `apps/web/src/components/ui/select.tsx`: replaced `@radix-ui/react-select` with `@base-ui/react/select`; bare re-exported `Select = SelectPrimitive.Root` to preserve generic `<Value, Multiple>` inference; replaced `Viewport` -> `List`, `ScrollUp/DownButton` -> `ScrollUp/DownArrow`, `Icon asChild` -> `render`, `position="popper"` -> `alignItemWithTrigger = false` on `Positioner`; forwarded `align`, `alignOffset`, `side`, `sideOffset`, `collisionPadding`, `alignItemWithTrigger` onto `Positioner`; rewrote `--radix-select-*` vars to `--available-height` / `--anchor-width` and added `data-highlighted` / `data-placeholder` styles.
- Updated all 37 `<Select>` call sites across 18 consumer files (`dashboard`, `expenses`, `leases`, `payments`, `properties`, `rent-schedules`, `units`, `data-table-pagination`, `settings-forms`, `record-expense-dialog`, `create-lease-dialog`, `edit-lease-dialog`, `lease-action-dialogs`, `allocate-credit-dialog`, `record-payment-dialog`, `reports-workspace`, `duplicate-unit-dialog`, `unit-form-dialog`) to:
  - pass `items` maps so `SelectValue` renders localized Arabic/English labels rather than raw IDs/enum codes;
  - remove per-component `dir={dir}` and unused local `dir` variables (direction is now supplied globally by `DirectionProvider`);
  - use `null` for empty controlled values with placeholders and null-safe `onValueChange` callbacks.
- Leftover scan (`@radix-ui|radix-ui|IconPlaceholder|asChild|--radix-`): clean (0 matches).

## Left alone

- None.

## Behavior changes

- `Select.Root` `onValueChange` widens to `(value: Value | null, eventDetails)`. All 37 call sites were updated to handle `null` safely.
- `Select.Value` uses `items` provided on `Select.Root` to render localized trigger text before the popup opens.

## Verify by hand

- Open filter selects on Dashboard, Properties, Units, Leases, Rent Schedules, Payments, Expenses, and Reports, plus form selects in Create/Edit Lease, Record Payment, Record Expense, Duplicate Unit, and Settings; confirm localized Arabic/English labels render (never raw UUIDs or `__all__`), placeholders show when empty, scrolling works on long lists, and keyboard navigation + typeahead work.
