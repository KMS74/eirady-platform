# Technical Decisions (Architecture Decision Records)

This document captures significant architectural and domain modeling decisions for the **Eirady** platform so future enhancements remain consistent with core financial and security guarantees.

---

## ADR-001: Modular Monolith in a `pnpm` Workspace Over Microservices

- **Status**: Accepted
- **Context**: The platform encompasses authentication, property/unit/tenant management, lease scheduling, payment allocations, expenses, attachments, notifications, and financial reporting, with future expansion planned for a tenant portal and public rental marketplace.
- **Decision**: Build a **NestJS Modular Monolith** (`apps/api`) paired with a **Next.js App Router** frontend (`apps/web`) and lightweight shared contract types (`packages/shared`) inside a `pnpm` workspace monorepo.
- **Consequences**:
  - Financial operations (`Payment` -> `PaymentAllocation` -> `RentSchedule` balance check -> `AuditLog`) execute inside a single ACID PostgreSQL transaction without distributed sagas or eventual-consistency drift.
  - Strict NestJS module boundaries (exporting service interfaces rather than leaking repositories across domains) allow extracting future modules (e.g., public marketplace search) only if scale ever justifies it.

---

## ADR-002: PostgreSQL `NUMERIC(14, 2)` + `Decimal.js` and `DATE` Calendar Columns

- **Status**: Accepted
- **Context**: JavaScript IEEE-754 `number` arithmetic introduces rounding drift (e.g., `0.1 + 0.2 !== 0.3`), and storing contractual calendar dates (`dueDate`, `startDate`, `paymentDate`) as UTC `TIMESTAMP` causes off-by-one-day shifts when crossing midnight between UTC and `Africa/Cairo` (`UTC+2` / `UTC+3` DST).
- **Decision**:
  1. Store all monetary figures as PostgreSQL `NUMERIC(14, 2)` (`@db.Decimal(14, 2)`), compute all business math exclusively via Prisma `Decimal` (`decimal.js`), and serialize monetary values across REST JSON payloads as fixed two-decimal strings (e.g., `"8500.00"`).
  2. Store all contractual and accounting calendar dates (`startDate`, `endDate`, `periodStart`, `periodEnd`, `dueDate`, `paymentDate`, `expenseDate`) as PostgreSQL `DATE` (`YYYY-MM-DD`), while evaluating "today" relative to the owner's configured timezone (`Africa/Cairo` default). System event timestamps (`createdAt`, `updatedAt`, `reversedAt`) use UTC `TIMESTAMPTZ`.
- **Consequences**:
  - Eliminates floating-point penny/piastre discrepancies across partial payments and multi-month allocations.
  - Guarantees a rent obligation due on the 1st or 31st of a month never shifts to the prior day due to timezone conversion.

---

## ADR-003: Defense-in-Depth Multi-Tenancy via Service Scoping + Composite `(id, owner_id)` Foreign Keys

- **Status**: Accepted
- **Context**: Tenant data isolation is a hard security invariant: Landlord A must never view, mutate, or associate records belonging to Landlord B (IDOR / cross-tenant linking).
- **Decision**:
  1. Include `owner_id UUID NOT NULL` on every landlord-owned table and derive `ownerId` exclusively from the authenticated session (`@CurrentOwner()`), never from request payloads or query parameters.
  2. Define composite unique constraints `UNIQUE (id, owner_id)` on parent tables (`properties`, `units`, `tenants`, `leases`, `rent_schedules`, `payments`) and use **composite foreign keys** on child/join tables — e.g., `(lease_id, owner_id) REFERENCES leases(id, owner_id)` and `(rent_schedule_id, owner_id) REFERENCES rent_schedules(id, owner_id)`.
- **Consequences**:
  - Even if an application query omitted a secondary check on a related entity ID, PostgreSQL itself rejects any cross-owner foreign key reference with an integrity violation.

---

## ADR-004: Database-Enforced Non-Overlapping Active Leases (`btree_gist`) & Derived Unit Occupancy

- **Status**: Accepted
- **Context**: Two active leases must never overlap in dates on the same unit, and manually toggled unit occupancy fields inevitably drift out of sync with lease start/end/termination dates.
- **Decision**:
  1. Enable PostgreSQL `btree_gist` in migrations and enforce `EXCLUDE USING gist (unit_id WITH =, daterange(start_date, end_date, '[]') WITH &&) WHERE (status = 'ACTIVE')` on `leases`, backed by pre-check validation in `LeasesService` for user-friendly error messages.
  2. Derive unit occupancy (`OCCUPIED` vs. `VACANT`) dynamically from active leases covering the reference date (`today` in `Africa/Cairo`), keeping `Unit.administrativeStatus` (`ACTIVE`, `MAINTENANCE`, `ARCHIVED`) strictly for operational availability.
- **Consequences**:
  - Race conditions between two concurrent lease activations on the same unit are prevented at the database engine level.
  - Dashboard occupied/vacant counts always agree 100% with active lease contracts.

---

## ADR-005: Append-Only Financial Ledger, Explicit Reversals, Idempotency Keys, and Row Locking

- **Status**: Accepted
- **Context**: Hard-deleting payments or expenses destroys accounting auditability, and mobile connections in daily landlord usage can retry `POST /payments` requests or trigger concurrent allocations against the same rent schedule.
- **Decision**:
  1. Prohibit `DELETE` operations on `payments`, `payment_allocations`, `deposit_transactions`, and `expenses`. Corrections use explicit reversal actions requiring `reversalReason`, setting `status = 'REVERSED'` (and `is_reversed = true` on allocations), and writing an `AuditLog` entry inside the same transaction.
  2. Require/support `idempotencyKey` (`UNIQUE (owner_id, idempotency_key)`) on payment and expense creation endpoints.
  3. Acquire `SELECT ... FOR UPDATE` locks on target `Payment` and `RentSchedule` rows in deterministic order (`due_date ASC, period_start ASC, id ASC`) inside `prisma.$transaction` during payment allocation and reversal.
- **Consequences**:
  - Guarantees all 7 financial invariants hold under concurrent requests without deadlocks or double-counted collections.

---

## ADR-006: Lease-Scoped Unallocated Credit, Rent Amendments & Early Termination Voiding

- **Status**: Accepted
- **Context**: Real-world Egyptian rental workflows frequently involve lump-sum advance payments (e.g., paying 3 or 6 months ahead via InstaPay or cash), mid-contract rent adjustments, and early move-outs.
- **Decision**:
  1. **Unallocated Credit**: Excess payment amounts (`payment.amount - SUM(valid allocations)`) remain scoped to the specific `Lease` as unallocated credit and can be applied to upcoming schedules on that lease via an audited allocation action.
  2. **Rent Amendments**: Active lease rent changes go through `RentAmendment` (`effectiveFromPeriodStart`, `previousRent`, `newRent`, `reason`), updating only unallocated schedules on or after `effectiveFromPeriodStart` and never mutating past or partially/fully paid schedules.
  3. **Partial Overdue & Early Termination**: Past-due `PARTIALLY_PAID` schedules (`dueDate < todayCairo`) contribute their unpaid remainder (`amountDue - validAllocatedAmount`) to Overdue Rent totals. Early lease termination marks future unallocated schedules after the termination date as `VOIDED` (never deleted).
- **Consequences**:
  - Preserves complete historical ledger accuracy while cleanly handling advance payments, rent escalations, partial arrears, and early move-outs.

---

## ADR-007: Dedicated `DepositTransaction` Ledger Isolated from Rental Cash Flow

- **Status**: Accepted
- **Context**: Security deposits (*تأمين الإيجار*) are custodial liabilities held by the landlord—not rental revenue—yet landlords still need to track whether the deposit was collected, partially deducted for move-out repairs, or refunded.
- **Decision**: Model security deposits via `Lease.securityDeposit` (contractual agreed amount) plus a dedicated `DepositTransaction` table (`COLLECTION`, `DEDUCTION`, `REFUND`, `REVERSAL`), strictly excluded from `Payment`, `Collected Rent`, `Expected Rent`, `Net Cash Flow`, and `Collection Rate`.
- **Consequences**:
  - Landlords gain full visibility into deposit balances per lease without inflating rental income or cash-flow profitability metrics.

---

## ADR-008: EGP-Only MVP Aggregations with Future-Proof `currency` Columns

- **Status**: Accepted
- **Context**: The primary market is individual landlords in Egypt transacting in Egyptian Pounds (`EGP`), whereas unrestricted multi-currency mixing without FX tables produces invalid `SUM(amount)` dashboard totals.
- **Decision**: Enforce `currency = 'EGP'` validation in MVP DTOs while retaining `currency VARCHAR(3) NOT NULL DEFAULT 'EGP'` on `Lease`, `RentSchedule`, `Payment`, `DepositTransaction`, and `Expense`.
- **Consequences**:
  - Dashboard KPIs and SQL reports perform fast, unambiguous single-currency aggregations today, while future multi-currency portfolio support only requires grouping by `currency` without altering table schemas.

---

## ADR-009: Argon2id + `HttpOnly` Cookie JWT Access & Rotating Refresh Tokens

- **Status**: Accepted
- **Context**: Storing bearer JWTs in `localStorage` exposes landlord financial accounts to token theft if any XSS vector occurs, while pure stateless JWTs cannot revoke compromised sessions on logout.
- **Decision**: Hash passwords with **Argon2id**; issue short-lived Access JWTs (`15m`) and rotating Refresh Tokens (`7d`, stored hashed in `refresh_tokens` table with family/revocation tracking) via `HttpOnly`, `Secure` (in prod), `SameSite=Lax` cookies, paired with strict CORS origin allowlisting and `@nestjs/throttler` rate limiting.
- **Consequences**:
  - Works seamlessly with both Next.js Server Components (forwarding cookies) and Client Components (`credentials: 'include'`) while supporting immediate server-side session revocation.

---

## ADR-010: Arabic-First (`ar-EG`) RTL UX & UTF-8 BOM Spreadsheet Exports

- **Status**: Accepted
- **Context**: Arabic is the default operating language for Egyptian landlords, and switching between Arabic (`RTL`) and English (`LTR`) breaks UI alignment if directional CSS (`ml-*`, `mr-*`, `left-*`, `right-*`) is hardcoded. Additionally, Microsoft Excel on Windows garbles Arabic UTF-8 CSV exports unless a UTF-8 Byte Order Mark (`\uFEFF`) is prepended.
- **Decision**:
  1. Default locale to `ar` (`dir="rtl"`) via `next-intl` with instant toggle to `en` (`dir="ltr"`), persisted per user profile and cookie.
  2. Enforce logical Tailwind CSS utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `border-s-*`), `tabular-nums` alignment (`ar-EG-u-nu-latn` Western tabular numerals), and a clean 3-family variable font stack (`Noto Sans Arabic` for Arabic RTL, `Plus Jakarta Sans` for English LTR, and `JetBrains Mono` for aligned currency/reference codes).
  3. Prepend UTF-8 BOM (`\uFEFF`) and neutralize spreadsheet formula triggers (`=`, `+`, `-`, `@`) on all CSV exports alongside styled RTL-aware `exceljs` `.xlsx` workbooks.
- **Consequences**:
  - Both RTL Arabic and LTR English layouts render natively without duplicate stylesheets, and exported financial reports open cleanly in Excel on Egyptian Windows machines.

---

## ADR-011: BullMQ Daily `Africa/Cairo` Notifications & Idempotent Alert Deduplication

- **Status**: Accepted
- **Context**: Rent obligations transition into `DUE` and `OVERDUE` states by calendar date in `Africa/Cairo`. Running background alert scans inside the modular monolith must never duplicate notifications on restarts/retries or leave open Redis handles during Jest E2E test suites.
- **Decision**:
  1. Run a BullMQ repeatable scheduler (`0 7 * * *`, `tz: 'Africa/Cairo'`) backed by Redis (`ioredis`) inside `NotificationsWorkerService`, automatically skipped when `NODE_ENV === 'test'` or `ENABLE_NOTIFICATIONS_WORKER=false`.
  2. Deduplicate notifications per `(ownerId, entityType='RENT_SCHEDULE', entityId, type)` so daily runs and manual landlord refreshes (`POST /api/v1/notifications/scan`) are 100% idempotent.
  3. Enable NestJS `enableShutdownHooks()` and structured `X-Request-Id` HTTP logging for clean Docker/container orchestration.
- **Consequences**:
  - Reliable daily Egyptian-timezone rent alerts with zero duplicate spam, zero test flakiness, and graceful container restarts.

---

## ADR-012: Prepaid Period Billing via Paymob Unified Checkout Intention API + SHA-512 HMAC Webhooks

- **Status**: Accepted
- **Context**: In Egypt, a large share of Micro-SaaS subscribers pay via mobile wallets (Vodafone/Orange/Etisalat Cash) or Fawry/Aman kiosks in addition to Visa/Mastercard/Meeza cards. Card-only MOTO auto-recurring subscriptions exclude wallet and kiosk payers.
- **Decision**:
  1. Model subscriptions around prepaid `MONTHLY` and `ANNUAL` (2 months free) billing periods initialized through Paymob's Unified Checkout **Intention API** (`POST /v1/intention/`) behind a `BillingProvider` interface (`PaymobBillingProvider` for production/sandbox, `MockBillingProvider` for local dev & CI).
  2. Stack early renewals onto `currentPeriodEnd` so renewing early never forfeits remaining days, and credit unused current-period value automatically via `Decimal` proration when upgrading mid-cycle.
  3. Verify Paymob callbacks against the official 20-field lexicographical concatenation using SHA-512 HMAC and `crypto.timingSafeEqual`, verify settled amount/currency against the `BillingInvoice`, and enforce idempotency via `BillingWebhookEvent.eventKey`.
- **Consequences**:
  - Supports every major Egyptian payment method in `EGP` from day one, eliminates double-extension bugs on webhook retries, and keeps the provider interface clean for adding optional card auto-renew later.

---

## ADR-013: Trust-Preserving Soft Downgrade Policy on Subscription Expiry

- **Status**: Accepted
- **Context**: Locking landlords out of their financial ledger or blocking rent payment recording when a trial or paid plan expires undermines trust in an accounting system of record.
- **Decision**:
  1. Compute `effectivePlan` deterministically in real time (`TRIALING`, `ACTIVE`, `PAST_DUE` within 3-day grace, or `CANCELED` before `currentPeriodEnd` → subscribed tier; otherwise `FREE`).
  2. On downgrade/expiry to `FREE`: preserve 100% read access to all properties, units, leases, schedules, and basic reports, and allow recording payments, logging expenses, and extending `endDate` on **existing** active leases so tenants and financial ledgers remain undisturbed.
  3. Enforce **both** `properties` and `units` tier caps (`HTTP 402 Payment Required` with structured `PLAN_LIMIT_REACHED` / `FEATURE_NOT_IN_PLAN` metadata) on creating/restoring properties (validating restored property + its non-archived units), creating/duplicating/activating units, creating new leases, and activating `DRAFT` leases, plus storage caps on attachment uploads and feature gates on Excel/CSV exports, advanced reports, and white-label receipt branding.
  4. Count active units only within non-archived properties (`property.status !== 'ARCHIVED'`) so landlords who choose to archive surplus buildings immediately reclaim Free quota without losing unit metadata, and provide safe `DELETE /attachments/:id` for unlinked or `DRAFT`-lease attachments while keeping posted financial proof immutable.
- **Consequences**:
  - Landlords can adopt Eirady risk-free knowing their accounting history is never held hostage, while natural portfolio growth and accountant exports drive clean upgrades.

---

## ADR-014: Strict Email Verification via POST-Consumed SHA-256 Single-Use Tokens

- **Status**: Accepted
- **Context**: Requiring email verification at registration prevents disposable/typo signups and confirms contactability before granting trial access or accepting billing webhooks/invoices. However, naive `GET /verify-email?token=...` links are prematurely consumed by email security link-prefetchers, and unverified-account responses can leak account existence.
- **Decision**:
  1. Store only SHA-256 hashes of 32-byte opaque verification tokens in `email_verification_tokens` (`expiresAt`, `usedAt`, `revokedAt`), linked to `User.emailVerifiedAt`.
  2. Enforce a strict gate on `register` (no session cookies issued), `login` (verify Argon2id password before returning `403 EMAIL_NOT_VERIFIED`), and `refresh`, while resetting the 14-day Pro trial window upon first verification.
  3. Consume tokens strictly via `POST /api/v1/auth/verify-email` from the Next.js `/verify-email` page (deduplicated client-side against React StrictMode double-mounts), and keep `POST /api/v1/auth/resend-verification` cooldown-throttled and anti-enumerating.
  4. Abstract email delivery behind `MAIL_TRANSPORT_TOKEN` (`SmtpMailTransport` with Nodemailer + Mailpit locally, `MockMailTransport` in-memory outbox in unit/E2E tests).
- **Consequences**:
  - Link scanners cannot burn tokens before the user clicks, database leaks cannot expose active verification tokens, and automated tests verify full email flows deterministically with zero external SMTP dependency.

---

## ADR-015: Next.js 16 Cache Components (`'use cache'`) & Partial Prerendering (PPR)

- **Status**: Accepted
- **Context**: Public marketing, pricing, FAQ, About, and legal pages are predominantly static bilingual content, yet their navbar and CTAs adapt dynamically based on whether the visitor has an active session cookie (`AUTH_COOKIE_NAMES`).
- **Decision**:
  1. Enable `cacheComponents: true` and `partialPrefetching: true` in `apps/web/next.config.mjs`.
  2. Cache pure static bilingual page sections with `'use cache'`, `cacheLife('days')`, and semantic `cacheTag(...)` identifiers while wrapping `cookies()` and `useSearchParams()` boundaries inside `<React.Suspense>`.
  3. Keep SEO metadata routes (`/sitemap.xml`, `/robots.txt`) purely static (using explicit release timestamps instead of runtime `new Date()` calls) so they prerender at build time.
- **Consequences**:
  - Public routes prerender instantaneously (`◐ Partial Prerender`) while still streaming accurate authenticated CTAs without client layout shift or uncached full-page SSR overhead.

---

## ADR-016: Tailwind CSS v4 (`@theme inline`) & shadcn/ui v4 Migration to Base UI (`@base-ui/react`)

- **Status**: Accepted
- **Context**: Maintaining Tailwind v3 alongside 11 separate `@radix-ui/react-*` packages added dependency sprawl, inconsistent RTL direction props across individual `<Select>` instances, and legacy `tailwind.config.ts` configuration overhead.
- **Decision**:
  1. Upgrade to **Tailwind CSS v4** (`@tailwindcss/postcss`, `@import "tailwindcss"`, `@theme inline` token mapping in `apps/web/src/app/globals.css`, `tw-animate-css`), removing `tailwind.config.ts` and `autoprefixer`.
  2. Switch `shadcn/ui` to the **`base-nova`** style backed by a single **`@base-ui/react`** package, wrapping `AppProviders` in Base UI's global `DirectionProvider` for automatic RTL/LTR handling.
  3. Migrate all 12 UI primitives (plus the new Base UI `Accordion`) in-place, replacing Radix `asChild` with Base UI `render` (+ `nativeButton={false}` on non-button elements) and supplying explicit localized `items` maps to every `<Select>` so triggers always display translated labels instead of raw enum codes.
- **Consequences**:
  - Zero `@radix-ui/*` dependencies remain in the workspace, RTL behavior is centralized at the provider level, and CSS token definitions live directly in `globals.css`.

---

## ADR-017: Public Contact Us Persistence, Dual Non-Blocking Email & Spam Defense

- **Status**: Accepted
- **Context**: Prospective landlords and existing users need a reliable way to contact the Eirady team from `/contact` without losing leads if an external SMTP provider experiences transient errors, and without exposing an unauthenticated email relay to spambots.
- **Decision**:
  1. Persist every legitimate submission in PostgreSQL (`contact_inquiries`, `ContactInquiry`) with a unique human-readable tracking code (`IRD-YYYY-XXXXXX`), `topic`, optional `portfolioSize`, `locale`, `status`, and request metadata before attempting email delivery.
  2. Dispatch two emails non-blockingly via `MailService`: (a) an owner notification sent to `CONTACT_RECIPIENT_EMAIL` (falling back to the address in `MAIL_FROM`) with `Reply-To` set to the submitter's email, and (b) a localized Arabic/English confirmation receipt to the submitter containing the `IRD-YYYY-XXXXXX` reference code. Email errors are logged without failing the stored inquiry.
  3. Protect `POST /api/v1/contact` with `@Throttle({ default: { limit: 5, ttl: 600_000 } })`, strict `class-validator` + Zod validation, and an invisible honeypot field (`website`) that silently returns `201` with a dummy reference code while skipping DB writes and email dispatch.
- **Consequences**:
  - Leads are never lost to transient SMTP hiccups, owners can reply directly from Gmail/email clients via `Reply-To`, and automated spam submissions are absorbed quietly without burning SMTP quota.

---

## ADR-018: Deterministic Pre-Generated Periodic Rent Escalation with Shared Integer-Piaster Math

- **Status**: Accepted
- **Context**: Multi-year residential and commercial leases in Egypt commonly include an annual rent escalation (typically 10% compounded yearly or a fixed EGP step). Computing increases via a scheduled cron job that mutates rent schedules mid-lease risks missed runs, drift between frontend previews and backend obligations, and fragile interaction with manual `RentAmendment` records.
- **Decision**:
  1. Persist escalation configuration directly on `Lease` (`escalationType`: `NONE | PERCENT | FIXED_AMOUNT`, `escalationValue`, `escalationIntervalMonths` default `12`, `escalationRounding` default `NEAREST_1`) available on all plans.
  2. Implement the pure step-by-step escalation math (`applyEscalationPiasters`, `computeEscalationTimeline`) once in `packages/shared/src/rent-escalation.ts` using exact `BigInt` integer piasters and `HALF_UP` rounding (`NEAREST_1`, `NEAREST_5`, `NEAREST_10`, `NONE`), iteratively applying each step to the previous step's rounded rent.
  3. Invoke this shared engine inside `buildMonthlyScheduleSpecs` whenever schedules are generated, corrected (`FULL_ACTIVE`), extended (`ACTIVE_EXTENSION`), or amended (`amendRent`). Manual `RentAmendment` records rebase subsequent escalation steps from the amended rent while leaving historical and payment-allocated schedules immutable.
  4. Treat escalation changes under the existing `classifyLeaseUpdate` policy (editable freely on `DRAFT` and cleanly on `FULL_ACTIVE` with an audit reason; locked once payments/amendments/schedule edits exist).
  5. Emit idempotent `RENT_ESCALATION_UPCOMING` in-app notifications (`entityType: 'LEASE'`, deduplicated per lease + step effective date) 30 days ahead of each scheduled escalation during `NotificationsService.scanAndGenerateForOwner`.
- **Consequences**:
  - Zero background mutation cron jobs are needed to enforce contractual rent increases; expected rent and cash-flow reports reflect multi-year escalations immediately upon activation.
  - Web form live previews and backend `RentSchedule` generation are guaranteed to match to the exact piaster via shared logic and parity unit tests.

---

## ADR-019: Immutable Finalized Unit Inspections, Client-Side Photo Compression & Deposit Evidence Linking

- **Status**: Accepted
- **Context**: Security deposit disputes at tenant move-out are one of the highest-friction pain points for Egyptian landlords. Storing scattered before/after photos in WhatsApp threads provides weak evidence, while unrestricted editing or deletion of historical handover reports undermines trust. Meanwhile, raw 5–8 MB phone photos can rapidly exhaust storage quotas and stall over mobile networks.
- **Decision**:
  1. Model unit handovers via `UnitInspection` (`UNIQUE (lease_id, type)` for one `MOVE_IN` and one `MOVE_OUT` per lease) and `InspectionItem` (`UNIQUE (inspection_id, area_key)`), backed by composite `(id, owner_id)` foreign keys and linked multi-photo rows in `Attachment` (`entityType = 'INSPECTION'`, nullable `inspectionId` / `inspectionItemId`).
  2. Enforce a two-state lifecycle (`DRAFT` → `FINALIZED`): once finalized (`POST /inspections/:id/finalize`), the inspection, its items, and every attached photo become immutable (`AttachmentsService.remove` rejects deletion with `409 Conflict`, and `evaluateLeaseDeletion` blocks deleting leases with finalized inspections).
  3. Seed new `MOVE_IN` drafts from the 9-item Egyptian rental template (`packages/shared/src/inspections.ts`), and clone existing `MOVE_IN` items (including custom items) when creating `MOVE_OUT` so side-by-side comparison aligns 1-to-1 by `areaKey`.
  4. Allow `DepositTransaction` (`DEDUCTION`) records to reference a `FINALIZED` `MOVE_OUT` inspection on the same lease via `sourceInspectionId`, pre-filled directly from the before/after comparison view.
  5. Compress inspection photos client-side via `<canvas>` to ≤ 1600px (WebP/JPEG) before uploading through the existing S3 + storage-quota pipeline, and enforce `unitInspections` gating (`Starter+`) strictly on write endpoints while preserving full read-only access on downgrade (ADR-013).
- **Consequences**:
  - Handover evidence remains tamper-resistant and audit-linked to deposit deductions, mobile photo uploads stay fast and lightweight, and landlords who downgrade never lose visibility into past inspection reports.

---

## ADR-020: Audit-Safe Inspection Revisions, Append-Only Addendums & Itemized Repair Settlement

- **Status**: Accepted
- **Context**: Real-world landlords occasionally discover a typo right after finalizing an inspection (e.g., an extra zero on a meter reading) or need to record follow-up notes after handover (e.g., a missing AC remote noticed within 48h). Allowing silent in-place edits would destroy legal credibility, while refusing any post-finalization correction creates friction.
- **Decision**:
  1. **Controlled Reopen (`POST /inspections/:id/reopen`)**: Allowed only on `FINALIZED` inspections with **zero `POSTED` deposit deductions** referencing `sourceInspectionId`. Requires a mandatory correction reason (5–500 chars), stores the full pre-reopen snapshot in `AuditLog`, preserves `originalFinalizedAt` permanently, increments `revisionNumber`, stamps the reason on UI & printed PDFs, and permanently blocks hard-deleting any previously finalized inspection (`evaluateInspectionDelete`).
  2. **Append-Only Addendums (`InspectionAddendum` + `POST /inspections/:id/addendums`)**: Always allowed on any `FINALIZED` inspection (even after deposit deductions are posted). Appends immutable timestamped notes and optional S3 photos (`Attachment.inspectionAddendumId`, deletion blocked in `AttachmentsService.remove`) below the locked snapshot without altering original items or readings.
  3. **Draft Flexibility & Itemized Settlement**: Support inline renaming, reordering, deleting any draft item (with 1-click restore of removed defaults), furnished-unit quick-add chips, optional `quantity`/`room`, and per-item `estimatedRepairCost` (`Decimal(14, 2)`). `buildInspectionComparison` computes exact `Decimal.js` repair totals, flags quantity drops as worsened, and auto-pre-fills both `suggestedDeductionAmount` (capped at held deposit) and itemized deduction notes in `RecordDepositDialog`.
- **Consequences**:
  - Honest typos can be fixed safely without erasing history, post-handover notes remain chronologically verifiable even after financial settlement, and deposit deductions require zero manual math.

---

## ADR-021: Zero-Login Tenant Handover Sign-Off, Privacy-Scoped Share Links & Unit Checklist Memory

- **Status**: Accepted
- **Context**: In Egyptian residential rentals, tenants rarely create SaaS accounts, yet end-of-lease deposit disputes often hinge on proving the tenant actually reviewed and agreed to the move-in/move-out condition and meter readings. Additionally, furnished-apartment landlords repeatedly re-enter identical appliance lists whenever a unit turns over to a new tenant, and modern Egyptian compounds rely heavily on prepaid electricity/water/gas cards.
- **Decision**:
  1. **Privacy-Scoped Public Share Links (`POST /inspections/:id/share`, `DELETE /inspections/:id/share`, `GET /public/inspections/:token`)**: Generate 32-byte cryptographically random `base64url` tokens with configurable expiry (default 14 days, max 90 days) for `FINALIZED` inspections only. Public responses (`PublicInspectionViewDto`) strictly expose inspection readings, prepaid card state, checklist items, photos, and addendums — zero rent, deposit balance, or landlord financial/contact fields.
  2. **Touch-Screen Tenant Digital Sign-Off (`POST /public/inspections/:token/acknowledge`)**: Validate the HTML5 `<canvas>` PNG data URL (PNG magic header + `<= 250 KB`), store the signature as an immutable S3 `Attachment` (`AttachmentsService.remove` permanently blocks deletion), record signer name, timestamp, optional comment, IP, and User-Agent, emit an in-app `INSPECTION_TENANT_SIGNED` notification, embed the signature PNG directly in `@media print` reports, and lock landlord reopen permanently (`INSPECTION_TENANT_SIGNED`).
  3. **Reusable Unit Checklist Memory**: When a lease has no Move-In inspection yet, `GET /leases/:leaseId/inspections` surfaces `previousUnitTemplate` from the unit's most recent prior lease inspection. Creating Move-In with `cloneFromPreviousUnitInspection: true` clones only `areaKey`, `label`, `quantity`, `room`, and `sortOrder` — resetting all conditions to `GOOD` and omitting all prior tenant notes and photos.
  4. **Prepaid Utility Cards**: Store optional EGP card balances and handover flags for electricity, water, and gas on `UnitInspection`, surfaced in a collapsible card section and side-by-side comparison.
- **Consequences**:
  - Landlords can share a 1-tap WhatsApp link and obtain legally verifiable tenant sign-off in seconds without tenant registration friction, while unit turnover setup takes one click.

---

## ADR-022: Maintenance Tickets with Atomic Financial Settlement & Partial-Unique Periodic Inspections

- **Status**: Accepted
- **Context**: Individual landlords frequently juggle maintenance complaints over WhatsApp without a unified log of repair photos, technician details, or how each repair cost affected either property expenses or a tenant's security deposit. Separately, mid-lease routine inspections (`PERIODIC`) need to allow unlimited dated snapshots per active lease without weakening the one-`MOVE_IN` / one-`MOVE_OUT` uniqueness guarantee.
- **Decision**:
  1. **Partial Unique Index for `UnitInspection`**: Replace the table-wide `UNIQUE (lease_id, type)` constraint with a regular index `@@index([leaseId, type])` plus a PostgreSQL partial unique index `unit_inspections_lease_move_in_out_uidx ON unit_inspections (lease_id, type) WHERE type IN ('MOVE_IN', 'MOVE_OUT')`. This preserves strict 1-per-lease uniqueness for `MOVE_IN`/`MOVE_OUT` while permitting unlimited `PERIODIC` inspections on `ACTIVE` leases.
  2. **1-Click Inspection-to-Maintenance Bridge**: Add an optional `sourceInspectionItemId` (`onDelete: SetNull`, ownership-verified in `MaintenanceService.create`) on `MaintenanceRequest`. `GET /leases/:id/inspections/comparison` surfaces `moveOutItemId` and `linkedMaintenanceRequestId` on every comparison row so landlords can launch a pre-filled maintenance ticket from any worsened/damaged move-out item.
  3. **Terminal Ticket Lifecycle (`OPEN` → `IN_PROGRESS` → `RESOLVED` | `CANCELED`)**: `RESOLVED` and `CANCELED` tickets are terminal (with a 1-click **"Create Follow-Up Ticket"** action for recurring issues). Photos attached to `RESOLVED` tickets (`AttachmentEntityType.MAINTENANCE`, `Attachment.maintenanceRequestId`) are locked against deletion in both `MaintenanceService.removePhoto` and `AttachmentsService.remove`.
  4. **Atomic Financial Settlement (`POST /maintenance/:id/resolve`)**: Inside a single `prisma.$transaction`, resolving a ticket can atomically create a posted `Expense` (via `ExpensesService.createInTransaction`, auto-mapping maintenance trade categories via `@eirady/shared`) and/or a posted `DepositTransaction` `DEDUCTION` (via `LeasesService.recordDepositDeductionInTransaction`, validating held deposit balance). For `SHARED` splits, if either ledger write fails (e.g. tenant deduction exceeds held deposit), the entire transaction rolls back cleanly with zero orphaned expenses or status drift.
  5. **Entitlement & Soft-Downgrade Continuity**: Enable `maintenance` starting on `STARTER` (`STARTER`, `PRO`, `BUSINESS`) via `EntitlementsService.assertFeature(ownerId, 'maintenance')` on mutations, while keeping list/detail reads accessible on `FREE` downgrade (ADR-013).
- **Consequences**:
  - Maintenance costs reconcile 1-to-1 with financial reports and tenant security deposits without double-entry mistakes or partial failures, and mid-lease inspections integrate seamlessly into the existing handover workflow.

---

## ADR-023: `@eirady/*` Monorepo Scope & `@/*` ESM Path Alias Strategy

- **Status**: Accepted
- **Context**: The monorepo originally used temporary `@pms/*` package names and deep parent-relative imports (`../../...`) across `apps/api` (which runs as native Node.js ESM via `"type": "module"` and `"moduleResolution": "NodeNext"`), while `apps/web` already used `@/*`.
- **Decision**:
  1. Standardize the workspace root to `eirady` and all workspace packages to `@eirady/shared`, `@eirady/api`, and `@eirady/web`, with unified `eirady_*` / `eirady-*` cookies, BullMQ queues, NestJS metadata keys, and local Docker/CI defaults.
  2. Configure `"paths": { "@/*": ["./src/*"] }` in both `apps/web/tsconfig.json` and `apps/api/tsconfig.json` for all cross-folder imports (keeping same-directory `./` sibling imports intact).
  3. Preserve native Node ESM runtime compatibility in `apps/api` by rewriting emitted `dist/**/*.js` and `dist/**/*.d.ts` imports at build time via `tsc-alias -p tsconfig.build.json` (zero runtime overhead in Docker/Render/Vercel Serverless), using a lightweight Node 22+ `module.register` dev hook (`apps/api/scripts/register-dist-alias.mjs`) for `nest start --watch`, and configuring `resolve.alias` in `apps/api/vitest.shared.ts` for unit and E2E tests.
- **Consequences**:
  - Clean, consistent `@/*` and `@eirady/shared` imports across both apps with zero production ESM loader overhead.

---

## ADR-024: Privacy-Scoped Shareable Payment Receipts & Post-Payment WhatsApp Sharing

- **Status**: Accepted
- **Context**: In Egypt, rent confirmations are exchanged predominantly over WhatsApp. Plain-text `wa.me` summaries lacked a verifiable downloadable receipt, omitted covered rent months/advance balance details, allowed accidental sharing of reversed payments, and required landlords to navigate away from the payment dialog to share a receipt.
- **Decision**:
  1. **Zero-Login Shareable Receipt Links (`POST /payments/:id/receipt-share`, `DELETE /payments/:id/receipt-share`, `GET /public/receipts/:token`)**: Store an optional 32-byte `base64url` `receiptShareToken`, `receiptShareTokenExpiresAt` (default 90 days, configurable `1..365`), and `receiptSharedAt` on `Payment`. Repeating `POST` reuses an active unexpired token idempotently while refreshing `receiptSharedAt`, unless `regenerate: true` is passed.
  2. **Strict Privacy Scoping**: `GET /public/receipts/:token` (rate-limited at 30 req/min, `404` on invalid/revoked, `410` on expired) returns `PublicPaymentReceiptDto` containing only this payment's amount, covered months, advance credit, landlord branding, and property/unit info — never exposing tenant phone/email, internal IDs, or unrelated lease/deposit balances. `/receipt` and `/handover` are excluded in `robots.ts` and carry `noindex, nofollow` metadata.
  3. **Reversed Payment Safeguards**: Creating new share links for `REVERSED` payments is rejected with `409 Conflict`. Previously shared links remain visibly stamped with a prominent red `REVERSED / ملغي` banner and reversal reason until explicitly revoked by the landlord.
  4. **Post-Payment 1-Click Share Flow**: `RecordPaymentDialog` transitions into a confirmation screen upon save and pre-generates the share link in the background so landlords can tap **Send Receipt on WhatsApp** directly from `/dashboard`, `/payments`, or `/rent-schedules` with zero popup-blocker friction.
- **Consequences**:
  - Landlords share verifiable, printable bilingual receipts in one tap at zero messaging cost while preserving a clean upgrade path for automated Meta WhatsApp Cloud API delivery on Pro/Business tiers.
