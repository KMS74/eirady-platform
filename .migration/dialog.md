# dialog

2026-12-20, transformation engine (legacy `new-york` customized wrapper), migrated cleanly.

## Changed

- `apps/web/src/components/ui/dialog.tsx`: replaced `@radix-ui/react-dialog` with `@base-ui/react/dialog` (`Overlay` -> `Backdrop`, `Content` -> `Popup` without Positioner); preserved `data-dialog-content=""`, `glass-floating`, `dialog-scrollbar`, and close button styling; migrated animations from `data-[state=open/closed]:animate-in/out` to `data-starting-style` / `data-ending-style` transitions.
- Leftover scan (`@radix-ui|radix-ui|IconPlaceholder`): clean (0 matches).

## Left alone

- `confirm-action-dialog.tsx`, `attachment-preview-dialog.tsx`, and feature dialogs (consume the preserved `Dialog*` wrapper API cleanly).

## Behavior changes

None.

## Verify by hand

- Open any modal dialog (e.g. Create Property, Record Payment, Confirm Delete), verify backdrop blur + fade/scale transition, test Escape and outside-click dismissal, verify `dialog-scrollbar` on tall forms, and confirm focus returns to the trigger on close.
