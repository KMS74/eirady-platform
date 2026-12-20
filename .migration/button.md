# button

2026-12-20, transformation engine (legacy `new-york` customized wrapper), migrated cleanly.

## Changed

- `apps/web/src/components/ui/button.tsx`: replaced `@radix-ui/react-slot` (`Slot` + `asChild`) with `@base-ui/react/button` (`ButtonPrimitive`), supporting `render` and `nativeButton` natively while keeping all Eirady variants (`default`, `destructive`, `outline`, `secondary`, `ghost`, `glass`, `link`) and sizes.
- Updated 48 `<Button asChild>` call sites across 24 consumer files (`billing/invoices/[id]`, `billing/return`, `dashboard`, `leases`, `payments/[id]/receipt`, `payments`, `properties/[id]`, `properties`, `tenants`, `units`, `portfolio-limit-banner`, `sandbox-billing-banner`, `user-guide-document`, `hero-ledger-showcase`, `marketing-footer`, `marketing-navbar`, `pdf-guide-section`, `pricing-plans-interactive`, `pricing-section`, `attachment-preview-dialog`, `reset-password-form`, `verify-email-view`, `billing-settings`, `reports-workspace`) to `render={<Link ... />}` / `render={<a ... />}` with `nativeButton={false}`.
- Leftover scan (`@radix-ui|radix-ui|IconPlaceholder|asChild`): clean (0 matches).

## Left alone

- None.

## Behavior changes

None.

## Verify by hand

- Click primary CTA buttons, navbar links, receipt/invoice links, and table row icon-link buttons to verify navigation, hover states, disabled states, and keyboard focus rings.
