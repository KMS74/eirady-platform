# switch

2026-12-20, transformation engine (legacy `new-york` customized wrapper), migrated cleanly.

## Changed

- `apps/web/src/components/ui/switch.tsx`: replaced `@radix-ui/react-switch` with `@base-ui/react/switch`; rewrote `data-[state=checked]`/`data-[state=unchecked]` to `data-checked`/`data-unchecked`, and replaced `disabled:` with `data-disabled:` (Base UI renders `<span>` rather than `<button>`). Kept `rtl:data-checked:-translate-x-4`.
- Leftover scan (`@radix-ui|radix-ui|IconPlaceholder`): clean (0 matches).

## Left alone

- None.

## Behavior changes

None.

## Verify by hand

- Toggle the "Has unallocated credit only" switch on `/payments` in both Arabic (RTL) and English (LTR) and confirm smooth thumb slide in the correct direction and Space/Enter keyboard toggling.
