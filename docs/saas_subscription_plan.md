# Eirady → Micro‑SaaS: Subscription Plans, Billing (Paymob) & Feature Roadmap

## Goal

Eirady already has a complete financial core for landlords: properties, units, tenants, leases, rent schedules, FIFO payment allocation, receipts, expenses, 6 reports and daily alerts. What it lacks is the **commercial layer**: plans, usage limits, payment collection, a pricing page and launch material.

This plan has two parts:
1. **Phase A (built now):** subscription plans, enforcement of each plan's limits, Paymob billing in EGP, a pricing page, billing settings, legal pages, and updated marketing pages.
2. **Phases B–F (roadmap):** the 5 premium features you picked, each mapped to a plan tier. Each will get its own `/plan` cycle.

A separate go‑to‑market section covers how to promote the product.

---

## User Review Required

> [!IMPORTANT]
> **Plan structure & prices (EGP).** These are proposals for the Egyptian landlord market. They live in one shared config file, so changing them is a one-line edit.

| | **Free** (مجاني) | **Starter** (أساسي) | **Pro** (احترافي) ⭐ | **Business** (أعمال) |
|---|---|---|---|---|
| Monthly | 0 | **149 EGP** | **349 EGP** | **799 EGP** |
| Annual (2 months free) | 0 | 1,490 EGP | 3,490 EGP | 7,990 EGP |
| Units | 3 | 6 | 25 | 100 |
| Properties | 1 | 3 | Unlimited | Unlimited |
| Storage (contracts/receipts) | 200 MB | 2 GB | 10 GB | 50 GB |
| Core ledger, schedules, payments, receipts | ✅ | ✅ | ✅ | ✅ |
| Reports | 3 basic (view only) | All 6 + Excel/CSV | All 6 + Excel/CSV | All 6 + Excel/CSV |
| Receipt branding | "Powered by Eirady" | Your name/logo | Your name/logo | Your name/logo |
| In‑app alerts | ✅ | ✅ | ✅ | ✅ |
| *Roadmap:* lease renewal workflow | — | ✅ | ✅ | ✅ |
| *Roadmap:* Arabic contract templates (PDF) | — | — | ✅ | ✅ |
| *Roadmap:* WhatsApp/SMS/Email reminders | — | Email only | 300 msgs/mo | 1,500 msgs/mo |
| *Roadmap:* Tenant portal | — | — | ✅ | ✅ |
| *Roadmap:* Maintenance & vendors | — | — | ✅ | ✅ |
| *Roadmap:* Utilities & meter readings | — | — | — | ✅ |
| Support | Guide | Email | WhatsApp priority | WhatsApp priority + onboarding call |

- **14‑day Pro trial** for every new signup, no card needed. When it ends, the account drops to Free unless the user pays.

> [!WARNING]
> **What happens when someone downgrades.** I propose that we **never lock landlords out of their own financial data**. On a downgrade or expiry:
> - All existing data stays readable and exportable.
> - Recording payments and expenses on **existing** leases keeps working, so the ledger stays correct.
> - **Creating** new properties, units or leases above the Free limits is blocked with an upgrade prompt.
> - Premium‑only actions (Excel export, branded receipts) are disabled.
>
> The alternative is a hard read‑only lock. That converts users more aggressively, but it hurts trust in a financial tool.

> [!IMPORTANT]
> **Paymob merchant activation needs** a business or ID registration, published **Terms of Service, Privacy Policy and Refund Policy** pages, and a live domain. This plan adds those pages as bilingual templates. **Have them reviewed legally** before launch.

> [!NOTE]
> **Billing model: prepaid periods first, auto-renew second.** Paymob's recurring subscriptions only work with cards (they use MOTO integrations). Many Egyptian users pay with **mobile wallets or Fawry/kiosk**, and those can't recur. So:
> - **Phase A:** each month or year is paid upfront through Paymob Unified Checkout using the Intention API (card, wallet or kiosk), with renewal reminders 7, 3 and 1 days before expiry.
> - **Phase A.2 (optional, later):** card auto‑renew through the Paymob Subscriptions API.
>
> A `BillingProvider` interface keeps this swappable. There is also a `mock` provider for local development and E2E tests.

## Open Questions

> [!IMPORTANT]
> 1. **Prices and limits:** accept the table above, or adjust? (Example: 5 free units instead of 3.)
> 2. **Existing accounts:** give them a fresh 14‑day Pro trial (proposed), or a permanent free Starter plan as "founding members"?
> 3. **VAT:** are you registered for Egyptian VAT (14%)? If yes, prices are shown VAT‑inclusive and invoices show it separately.
> 4. **Team members** weren't in your feature picks, so the plan stays **single user per account**. Confirm that's fine for now. Business is the natural tier for it later.

---

## Architecture Overview

```mermaid
flowchart LR
  subgraph Web["apps/web (Next.js)"]
    P["/pricing page"] --> C["Checkout button"]
    S["Settings → Billing tab"] --> C
    G["UpgradeGate + 402 handler"]
    R["/billing/return"]
  end
  subgraph API["apps/api (NestJS)"]
    BC["BillingController"] --> BS["BillingService"]
    BS --> PROV{"BillingProvider"}
    PROV --> PM["PaymobProvider"]
    PROV --> MK["MockProvider (dev/test)"]
    EG["EntitlementGuard + @RequiresFeature"] --> ES["EntitlementsService"]
    SVC["Properties/Units/Leases/Attachments services"] --> ES
    WK["BullMQ daily job"] --> BS
    WH["POST /billing/webhooks/paymob (HMAC)"] --> BS
  end
  SH["packages/shared/plans.ts (single source of truth)"] --> P
  SH --> ES
  C -->|POST /billing/checkout| BC
  PM -->|redirect| PAY["Paymob Unified Checkout"]
  PAY -->|transaction callback| WH
  PAY -->|redirect| R
```

### Subscription state machine

```mermaid
stateDiagram-v2
  [*] --> TRIALING: register (14d Pro)
  TRIALING --> ACTIVE: payment succeeded
  TRIALING --> EXPIRED: trial ended, no payment
  ACTIVE --> ACTIVE: renewal paid (period extended)
  ACTIVE --> PAST_DUE: period ended (3-day grace)
  PAST_DUE --> ACTIVE: payment succeeded
  PAST_DUE --> EXPIRED: grace ended
  ACTIVE --> CANCELED: user cancels (access until period end)
  CANCELED --> EXPIRED: period end
  EXPIRED --> ACTIVE: payment succeeded
  note right of EXPIRED: effective plan = FREE
```

The **effective plan** is computed by a pure function: `TRIALING | ACTIVE | PAST_DUE | CANCELED (before period end)` → the subscribed plan; everything else → `FREE`.

---

## Proposed Changes — Phase A

### 1. Shared package (single source of truth)

#### [NEW] `packages/shared/src/plans.ts`
```ts
export const PLAN_CODES = ['FREE', 'STARTER', 'PRO', 'BUSINESS'] as const;
export type PlanCode = (typeof PLAN_CODES)[number];
export type BillingInterval = 'MONTHLY' | 'ANNUAL';

export type FeatureKey =
  | 'reportsAll' | 'reportsExport' | 'receiptBranding'
  // roadmap flags (defined now so gating UI is ready):
  | 'leaseRenewals' | 'contractTemplates' | 'tenantPortal'
  | 'maintenance' | 'utilities' | 'whatsappReminders' | 'emailReminders';

export interface PlanDefinition {
  code: PlanCode;
  priceEgp: Record<BillingInterval, number>; // whole EGP
  limits: { units: number | null; properties: number | null; storageMb: number; monthlyMessages: number };
  features: Record<FeatureKey, boolean>;
  highlighted?: boolean;
}

export const PLANS: Record<PlanCode, PlanDefinition> = { /* table above */ };
export const TRIAL_DAYS = 14;
export const GRACE_DAYS = 3;
export const TRIAL_PLAN: PlanCode = 'PRO';
```
#### [MODIFY] `packages/shared/src/index.ts`: re‑export `plans.ts`.
#### [MODIFY] `packages/shared/src/types.ts`: add the `EntitlementsResponse` and `SubscriptionResponse` DTO types.

---

### 2. Database (Prisma)

#### [MODIFY] `apps/api/prisma/schema.prisma`
```prisma
enum PlanCode { FREE STARTER PRO BUSINESS }
enum BillingInterval { MONTHLY ANNUAL }
enum SubscriptionStatus { TRIALING ACTIVE PAST_DUE CANCELED EXPIRED }
enum BillingInvoiceStatus { PENDING PAID FAILED EXPIRED }

model Subscription {
  id                 String             @id @default(uuid()) @db.Uuid
  ownerId            String             @unique @map("owner_id") @db.Uuid
  plan               PlanCode           @default(FREE)
  interval           BillingInterval?
  status             SubscriptionStatus @default(TRIALING)
  trialEndsAt        DateTime?          @map("trial_ends_at") @db.Timestamptz(3)
  currentPeriodStart DateTime?          @map("current_period_start") @db.Timestamptz(3)
  currentPeriodEnd   DateTime?          @map("current_period_end") @db.Timestamptz(3)
  cancelAtPeriodEnd  Boolean            @default(false) @map("cancel_at_period_end")
  provider           String             @default("paymob") @db.VarChar(30)
  providerRef        String?            @map("provider_ref") @db.VarChar(120) // future auto-renew id
  createdAt / updatedAt ...
  owner    User             @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  invoices BillingInvoice[]
  @@index([status, currentPeriodEnd])
  @@map("subscriptions")
}

model BillingInvoice {
  id                 String               @id @default(uuid()) @db.Uuid
  ownerId            String               @map("owner_id") @db.Uuid
  subscriptionId     String               @map("subscription_id") @db.Uuid
  number             String               @unique @db.VarChar(30)   // EIR-2026-000123
  plan               PlanCode
  interval           BillingInterval
  amount             Decimal              @db.Decimal(14, 2)
  currency           String               @default("EGP") @db.VarChar(3)
  status             BillingInvoiceStatus @default(PENDING)
  providerOrderId    String?              @unique @map("provider_order_id") @db.VarChar(120)
  providerTxnId      String?              @unique @map("provider_txn_id") @db.VarChar(120)
  paymentMethodLabel String?              @map("payment_method_label") @db.VarChar(60)
  periodStart        DateTime?            @map("period_start") @db.Timestamptz(3)
  periodEnd          DateTime?            @map("period_end") @db.Timestamptz(3)
  paidAt             DateTime?            @map("paid_at") @db.Timestamptz(3)
  createdAt          DateTime             @default(now()) @map("created_at") @db.Timestamptz(3)
  ...
  @@index([ownerId, createdAt])
  @@map("billing_invoices")
}

model BillingWebhookEvent {            // idempotency + forensic log
  id           String   @id @default(uuid()) @db.Uuid
  provider     String   @db.VarChar(30)
  eventKey     String   @unique @map("event_key") @db.VarChar(160) // provider txn id + success flag
  payload      Json
  hmacValid    Boolean  @map("hmac_valid")
  processedAt  DateTime? @map("processed_at") @db.Timestamptz(3)
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamptz(3)
  @@map("billing_webhook_events")
}
```
Also add `User.subscription Subscription?` and an optional `User.businessName` field, used for receipt branding.

#### [NEW] migration `add_subscriptions_and_billing`
Includes a SQL backfill that inserts a `TRIALING` Pro subscription (`trial_ends_at = now() + 14 days`) for every existing user. This depends on your answer to Open Question 2.

---

### 3. API: `billing` module (new)

#### [NEW] `apps/api/src/modules/billing/domain/subscription-state.ts` (pure, unit‑tested)
- `resolveEffectivePlan(sub, now): PlanCode`
- `computeNextPeriod(sub, interval, paidAt)`: if the current period is still active, the new period stacks on top of it (an early renewal doesn't lose days). Otherwise it starts at `paidAt`.
- `nextStatusOnDailyTick(sub, now)`: handles TRIALING → EXPIRED, ACTIVE → PAST_DUE → EXPIRED, and CANCELED → EXPIRED.
- Plan changes: an upgrade starts a new paid period right away and credits the unused value of the old one as a prorated discount. A downgrade takes effect at the end of the current period.

#### [NEW] `apps/api/src/modules/billing/domain/paymob-hmac.ts` (pure, unit‑tested)
- Transaction callback HMAC: concatenates Paymob's documented ordered field list, computes HMAC‑SHA512 with `PAYMOB_HMAC_SECRET`, and compares using `crypto.timingSafeEqual`.

#### [NEW] `apps/api/src/modules/billing/providers/billing-provider.interface.ts`
```ts
export interface BillingProvider {
  createCheckout(input: { invoice: BillingInvoice; customer: { name: string; email: string; phone?: string } })
    : Promise<{ checkoutUrl: string; providerOrderId: string }>;
  parseWebhook(req: { body: unknown; query: Record<string, string> })
    : { valid: boolean; eventKey: string; providerOrderId: string; providerTxnId: string; success: boolean; methodLabel?: string; amountCents: number };
}
```
#### [NEW] `providers/paymob.provider.ts`
Calls `POST https://accept.paymob.com/v1/intention/` with `Authorization: Token <PAYMOB_SECRET_KEY>`, the amount in cents, the configured integration IDs (card, wallet, kiosk), `special_reference = invoice.id`, a `notification_url` pointing at our webhook, and a `redirection_url` pointing at `/billing/return`. It returns the Unified Checkout URL: `https://accept.paymob.com/unifiedcheckout/?publicKey=…&clientSecret=…`.
#### [NEW] `providers/mock.provider.ts`
Returns `/billing/return?mock=1&invoice=…` and exposes a dev‑only endpoint that simulates a successful webhook. It is refused when `NODE_ENV=production`.

#### [NEW] `billing.service.ts`
- `startCheckout(ownerId, plan, interval)`: validates that the plan isn't FREE, computes the amount (prorated for upgrades), creates a `PENDING` invoice, and calls the provider.
- `handleWebhook(req)`:
  1. Verify the HMAC.
  2. Insert a `BillingWebhookEvent`. A unique `eventKey` makes it idempotent.
  3. Load the invoice by `providerOrderId` or `special_reference`.
  4. **Check that the amount matches the invoice.**
  5. In one transaction: invoice → PAID, subscription → ACTIVE with the new period.
  6. Write an audit log entry and an in‑app notification ("Payment received").
- `cancel(ownerId)`: sets `cancelAtPeriodEnd`. `resume(ownerId)`: clears it.
- `getSubscription` / `listInvoices` / `getInvoice` (a printable invoice, reusing the receipt page styling).
- `runDailyLifecycle()`: applies state transitions and sends trial and renewal reminders (in‑app now, email once Phase B adds an email sender).

#### [NEW] `entitlements.service.ts`
- `getEntitlements(ownerId)` → `{ plan, status, trialEndsAt, periodEnd, limits, usage: { units, properties, storageMb }, features }`. Results are cached per request.
- `assertCanCreate(ownerId, 'units' | 'properties', count = 1)` and `assertStorage(ownerId, bytes)`. When the limit is hit they throw `PlanLimitException`, which returns **HTTP 402** with `{ code: 'PLAN_LIMIT_REACHED', resource, limit, current, requiredPlan }`.
- `assertFeature(ownerId, feature)` throws 402 `FEATURE_NOT_IN_PLAN`.

#### [NEW] `common/decorators/requires-feature.decorator.ts` + `billing/guards/entitlement.guard.ts`
`@RequiresFeature('reportsExport')` is registered as a global guard that runs after `JwtAuthGuard`.

#### [NEW] `billing.controller.ts`
| Method | Route | Auth |
|---|---|---|
| GET | `/billing/plans` | Public |
| GET | `/billing/entitlements` | User |
| GET | `/billing/subscription` | User |
| POST | `/billing/checkout` `{ plan, interval }` | User (throttled) |
| POST | `/billing/cancel`, `/billing/resume` | User |
| GET | `/billing/invoices`, `/billing/invoices/:id` | User (owner‑scoped) |
| POST/GET | `/billing/webhooks/paymob` | Public + HMAC, raw body preserved |

#### [MODIFY] existing modules (enforcement hooks)
- `properties.service.ts` → `create`: `assertCanCreate('properties')`
- `units.service.ts` → `create`, `duplicate`: `assertCanCreate('units', n)`
- `attachments.service.ts` → `upload`: `assertStorage(bytes)`
- `reports.controller.ts` → export endpoints `@RequiresFeature('reportsExport')`. On Free, only the 3 basic reports are allowed (`reportsAll`).
- `auth.service.ts` → `register`: creates a `TRIALING` subscription in the same transaction.
- `notifications-worker.service.ts` → adds a second scheduled job, `daily-subscription-lifecycle`, at 06:30 Cairo time.
- `users` → profile gains a `businessName` field for receipt branding (gated by `receiptBranding`).
- `app.module.ts` → registers `BillingModule` and the global `EntitlementGuard`.
- `config/env.config.ts` → adds `BILLING_PROVIDER` (`mock` or `paymob`, default `mock`), `APP_PUBLIC_URL`, `API_PUBLIC_URL`, `PAYMOB_SECRET_KEY`, `PAYMOB_PUBLIC_KEY`, `PAYMOB_HMAC_SECRET` and `PAYMOB_INTEGRATION_IDS` (comma‑separated). The `PAYMOB_*` values are required only when the provider is `paymob`.
- `.env.example`, `docker-compose.prod.yml`, `README.md` → document the new variables.

---

### 4. Web app

#### Public / marketing
- **[NEW] `app/pricing/page.tsx`**: monthly/annual toggle ("save 2 months"), 4 plan cards (Pro highlighted), a full comparison table, an FAQ (trial, payment methods: card, Vodafone Cash and other wallets, Fawry; cancellation, data safety, downgrades) and a CTA. SEO metadata in Arabic and English.
- **[NEW] `components/marketing/pricing-section.tsx`**: a short version embedded in the home page.
- **[MODIFY] `marketing-content.ts`, `marketing-navbar.tsx`, `marketing-home-page.tsx`, `marketing-footer.tsx`**: add a "Pricing" nav link and change the CTAs to "Start your 14‑day free trial — no card required". Add a "Coming soon" roadmap strip (WhatsApp reminders, tenant portal, maintenance, contracts, utilities) to show momentum, a testimonials/social‑proof placeholder block, and legal links in the footer.
- **[NEW] `app/(legal)/terms`, `/privacy`, `/refund-policy` pages**: bilingual templates.
- **[MODIFY] `app/opengraph-image.tsx`, `manifest.ts`**: add a pricing‑aware share card.

#### In‑app
- **[NEW] `features/billing/hooks.ts`**: `useEntitlements`, `useSubscription`, `useInvoices`, `useCheckout`, `useCancelSubscription`.
- **[NEW] `features/billing/billing-settings.tsx`**: a "Billing" tab in `/settings` showing the current plan, status badge, renewal date, usage meters (units, properties, storage), upgrade/renew/cancel actions and invoice history.
- **[NEW] `app/(dashboard)/billing/return/page.tsx`**: polls the subscription after the Paymob redirect, then shows success or pending.
- **[NEW] `app/(dashboard)/billing/invoices/[id]/page.tsx`**: a printable invoice.
- **[NEW] `components/billing/upgrade-dialog.tsx` + `upgrade-gate.tsx`**: a contextual upsell such as "You've reached 3 units on Free — upgrade to Starter for 6".
- **[MODIFY] `lib/api/client.ts` + `error-messages.ts`**: catch 402 `PLAN_LIMIT_REACHED` / `FEATURE_NOT_IN_PLAN` globally and open the upgrade dialog.
- **[MODIFY] `dashboard-shell.tsx` / `top-header.tsx`**: show a trial countdown banner ("11 days left in your Pro trial") and a past‑due warning banner.
- **[MODIFY] `app-sidebar.tsx`**: add a plan badge plus an "Upgrade" card in the footer for Free and trial users.
- **[MODIFY] `reports-workspace.tsx`, `payments/[id]/receipt/page.tsx`**: lock icons on gated exports; branded vs. "Powered by Eirady" receipt footer.
- **[MODIFY] `messages/ar.json`, `messages/en.json`**: all new strings, Arabic first.

#### Docs
- **[MODIFY] `PROJECT_CONTEXT.md`, `IMPLEMENTATION_PLAN.md`** (adds a "Phase 6 — Monetization"), **`TECHNICAL_DECISIONS.md`** (new records: ADR‑009 for the prepaid billing model, ADR‑010 for the downgrade policy, ADR‑011 for entitlement enforcement).

---

## Feature Roadmap (Phases B–F, after Phase A)

Ordered by **revenue impact ÷ effort**, building on the existing engines:

| Phase | Feature | Tier | Why it sells | Key design notes |
|---|---|---|---|---|
| **B** | **Automated rent reminders** (WhatsApp, SMS, Email) | Starter (email), Pro/Business (WhatsApp/SMS quota) | Chasing late rent is the #1 pain point. Clearest ROI: "collect on time" | New `MessageChannel` and `OutboundMessage` models. WhatsApp Cloud API with Meta‑approved Arabic templates (before due, on due, overdue + receipt). Per‑tenant opt‑in. Monthly quota metered against `limits.monthlyMessages`. Reuses the existing daily schedule scan |
| **C** | **Lease renewal & expiry workflow + Arabic contract templates (PDF)** | Renewal: Starter+. Templates: Pro+ | Saves going to a lawyer or typing contracts. Prevents units sitting vacant | Expiry pipeline at 90/60/30 days. One‑click "Renew" creates a linked lease with an optional % increase. Template engine (Handlebars → HTML → PDF with Arabic RTL fonts) using lease/tenant/unit variables. The generated PDF is stored as the lease contract attachment |
| **D** | **Tenant self‑service portal** | Pro+ | Fewer "how much do I owe?" messages. Looks professional | Passwordless link sent by WhatsApp/SMS/email OTP, scoped to a single tenant. The tenant sees balance, schedules and receipts. **"I paid" flow:** the tenant uploads InstaPay proof, which creates a *pending payment* the landlord approves; it goes through the existing allocation engine only after approval. Online card payments to landlords would need each landlord to have their own Paymob account (marketplace/KYC), so that is deferred |
| **E** | **Maintenance requests & vendors** | Pro+ | Daily‑use feature that keeps users engaged | `MaintenanceRequest` (OPEN → IN_PROGRESS → RESOLVED) with photos, priority, unit and tenant. `Vendor` directory (plumber, electrician). **"Resolve → create Expense"** links into the existing expense ledger and profitability report. Tenants can submit requests through the portal (Phase D) |
| **F** | **Utilities & meter readings** | Business | Large buildings re-bill electricity, water and gas | ⚠️ **Financial engine change:** today `RentSchedule` only holds rent. This needs a generalized `Charge` model (type RENT/UTILITY/OTHER) so FIFO allocation, overdue logic and reports cover all receivables. A dedicated ADR and migration is required, so it comes last |

---

## Go‑to‑Market & Promotion (delivered as a separate artifact after approval)

- **Positioning:** "إيرادي — دفتر إيجارات ذكي لملاك العقارات في مصر" (Eirady — a smart rent ledger for landlords in Egypt). The edge over Excel and WhatsApp is FIFO allocation, keeping deposits separate, and Arabic receipts.
- **Ideal customer:** individual landlords with 2–30 units (Starter/Pro), plus small brokers and family property managers (Business).
- **Channels:**
  - Facebook landlord and real‑estate groups (Cairo, Giza, Alexandria, New Cairo).
  - TikTok/Reels: "how I stopped losing track of rent".
  - Arabic SEO landing pages ("برنامج إدارة إيجارات", rent management software; "حساب متأخرات الإيجار", calculating rent arrears).
  - Partnerships with brokers and compound management offices.
- **Growth mechanics:**
  - The 14‑day Pro trial.
  - A referral program: 1 free month for both people.
  - Branding on Free receipts as a viral loop: every receipt a tenant receives says "Powered by Eirady".
  - Annual discount for cash flow.
  - "Founding member" lifetime price for the first 100 paying users.
- **Launch checklist:** Paymob activation, legal pages, analytics (Plausible/GA4 with events for signup, trial start, checkout, paid), a support WhatsApp Business number, onboarding emails on days 0, 3, 10 and 13 of the trial, and a demo video.
- **Metrics:** trial → paid conversion, MRR, churn, activation (first lease plus first payment recorded within 48 hours).

---

## Verification Plan

### Automated tests
- **Unit (Jest)**, new `*.spec.ts` files:
  - `subscription-state.spec.ts`: every state transition, stacked renewals, upgrade proration, grace period, effective plan at boundary timestamps (Cairo time).
  - `paymob-hmac.spec.ts`: a known Paymob sample payload computes the documented HMAC, a tampered payload is rejected, timing-safe comparison.
  - `entitlements.service.spec.ts`: limits per plan, `null` meaning unlimited, 402 payload shape.
- **E2E**: new `test/phase6-billing.e2e-spec.ts` using `BILLING_PROVIDER=mock`:
  - Register → TRIALING Pro → entitlements correct.
  - On Free (forced expiry): the 4th unit → 402; Excel export → 402; recording a payment on an existing lease → still 201.
  - Checkout → mock webhook → invoice PAID, subscription ACTIVE, period correct.
  - **Replayed webhook** → no double extension (idempotency).
  - **Invalid HMAC** → 401, nothing changes. **Amount mismatch** → rejected.
  - IDOR: user B can't read user A's invoices.
- Commands:
```powershell
pnpm db:generate
pnpm --filter @eirady/api prisma:migrate
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
pnpm build
```

### Manual verification
1. Run with `BILLING_PROVIDER=mock`. Sign up → see the trial banner → open `/pricing` → upgrade → the return page shows success → Settings → Billing shows ACTIVE plus an invoice.
2. Use the dev helper to force-expire → try adding a 4th unit → the upgrade dialog appears → existing data and payments still work.
3. Switch the language to EN and back to AR (RTL) and check that pricing, billing, legal and banner text renders correctly in light and dark mode.
4. **Paymob sandbox** (needs your test keys): set `BILLING_PROVIDER=paymob`, expose the API with a tunnel for the webhook, pay with a Paymob test card and test wallet, and confirm activation and the invoice.
