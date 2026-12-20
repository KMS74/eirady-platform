# popover

2026-12-20, transformation engine (legacy `new-york` customized wrapper), migrated cleanly.

## Changed

- `apps/web/src/components/ui/popover.tsx`: replaced `@radix-ui/react-popover` with `@base-ui/react/popover` (`Portal > Positioner > Popup`); forwarded `align`, `alignOffset`, `side`, `sideOffset`, `collisionPadding` onto `Positioner`; migrated animations to `data-starting-style` / `data-ending-style` transitions; exported `PopoverClose` and dropped unused `PopoverAnchor`.
- `apps/web/src/components/ui/date-picker.tsx`: migrated `PopoverTrigger asChild` -> `render`, added `sr-only` `PopoverClose` inside `PopoverContent` for modal focus-trap support.
- `apps/web/src/features/units/floor-display.tsx`: migrated `PopoverTrigger asChild` -> `render`, added `sr-only` `PopoverClose` inside `PopoverContent`.
- `apps/web/src/components/layout/notification-center.tsx`: migrated `PopoverTrigger asChild` -> `render` (composed with `TooltipTrigger`).
- Leftover scan (`@radix-ui|radix-ui|IconPlaceholder|asChild`): clean (0 matches).

## Left alone

- `apps/web/src/components/ui/calendar.tsx` (`react-day-picker`, not Radix).

## Behavior changes

- `PopoverAnchor` has no Base UI part equivalent and was removed (verified unused across the codebase).
- Modal popovers (`DatePicker`, `FloorPopover`) include an `sr-only` `PopoverClose` control per Base UI's focus-trapping contract.

## Verify by hand

- Open `NotificationCenter` bell popover, `DatePicker` calendar popover, and unit duplicate floor popover; verify positioning in RTL and LTR, Tab focus navigation, Escape dismissal, and outside-click dismissal.
