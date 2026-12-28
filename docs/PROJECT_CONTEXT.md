# Project Context — Financial-First Property Management SaaS

## 1. Product Vision & Positioning

- **Positioning**: Financial-First Property Management SaaS for the Egyptian rental market.
- **Core Value Proposition**: *"Know exactly how much rent you should collect, how much you have collected, what remains outstanding, and how much your properties actually generate."*
- **Primary Audience**: Individual landlords in Egypt managing 1–10 rental units who currently rely on spreadsheets, paper notebooks, or WhatsApp messages.
- **Secondary Audience**: Larger private portfolios and small property management offices.
- **MVP Strategy**: Deliver a rock-solid landlord financial & operational SaaS first. Public marketplace listings are intentionally out of MVP scope, while entity boundaries (`Property`, `Unit`, `Tenant`, `User`, `Lease`) remain clean to accommodate future expansion into:
  - Tenant self-service portal & online rent collection (InstaPay / Paymob / Fawry integrations).
  - Public rental marketplace, property search, viewing requests, and featured listings.
  - Automated WhatsApp/SMS/Email payment reminders.

---

## 2. Technology Stack

| Layer | Technology Choices |
| :--- | :--- |
| **Monorepo** | `pnpm` Workspaces (`apps/api`, `apps/web`, `packages/shared`) |
| **Frontend (`apps/web`)** | Next.js 16.5 (App Router, Cache Components + Partial Prerendering/PPR), React 19, TypeScript (`strict: true`), Tailwind CSS v4 (`@tailwindcss/postcss`, logical RTL/LTR utilities), `shadcn/ui` v4 (`base-nova`) on `@base-ui/react`, `lucide-react`, TanStack Query, React Hook Form + Zod, `next-intl` (`ar` default RTL, `en` LTR), `Noto Sans Arabic` + `Plus Jakarta Sans` + `JetBrains Mono`, Recharts, `@vercel/analytics`, opt-in `@sentry/nextjs` |
| **Backend (`apps/api`)** | NestJS 11 Modular Monolith, TypeScript (`strict: true`), REST API, Swagger / OpenAPI, Prisma 6.5 ORM, `decimal.js`, Argon2id, `HttpOnly` JWT + Rotating Refresh Tokens, `@nestjs/throttler`, Nodemailer SMTP, opt-in `@sentry/nestjs` |
| **Database & Storage** | PostgreSQL 16 (`NUMERIC(14,2)`, `DATE`, `btree_gist` exclusion constraints, composite owner FKs), S3-compatible object storage (RustFS locally / Backblaze B2 or Cloudflare R2 in production), Redis 7 + BullMQ (background jobs, or Vercel Cron in serverless deployments) |
| **Infrastructure & QA** | Docker & Docker Compose (incl. Mailpit local SMTP trap), Render Blueprint (`render.yaml`) or Vercel Serverless API, environment validation via Zod, Jest unit tests, Supertest PostgreSQL integration tests, GitHub Actions CI |

---

## 3. Target Monorepo Structure

```text
property-management-saas/
├── .github/workflows/ci.yml
├── apps/
│   ├── api/                            # NestJS Modular Monolith (Port 4000)
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/             # Prisma + raw PostgreSQL constraint migrations
│   │   │   └── seed.ts                 # Dev/demo seed data only
│   │   ├── src/
│   │   │   ├── common/                 # Guards, @CurrentOwner, filters, pipes, Decimal utilities
│   │   │   ├── config/                 # Validated environment config
│   │   │   ├── database/               # PrismaService & transaction helpers
│   │   │   └── modules/
│   │   │       ├── account/            # ZIP data export & 14-day grace account deletion
│   │   │       ├── attachments/        # S3/RustFS/B2 upload validation & presigned URLs
│   │   │       ├── audit-logs/         # Immutable financial & security audit log
│   │   │       ├── auth/               # JWT + rotating refresh, email verification, password reset
│   │   │       ├── billing/            # SaaS subscriptions, Paymob Intention API & entitlements
│   │   │       ├── contact/            # Public Contact Us inquiries (throttled, honeypot, dual email)
│   │   │       ├── expenses/           # Property/unit expenses & reversals
│   │   │       ├── inspections/        # Move-in, periodic, & move-out inspections, photos & tenant sign-off
│   │   │       ├── leases/             # Contracts, RentAmendments, DepositTransactions
│   │   │       ├── mail/               # Swappable SMTP (Gmail/Brevo/Resend/Mailpit) & mock transport
│   │   │       ├── maintenance/        # Maintenance tickets, photos & atomic Expense/Deposit settlement
│   │   │       ├── notifications/      # In-app alerts, BullMQ worker & daily internal cron
│   │   │       ├── payments/           # FIFO/manual allocations, lease credit, reversals, receipts
│   │   │       ├── properties/
│   │   │       ├── rent-schedules/     # Idempotent obligation generator & status engine
│   │   │       ├── reports/            # Dashboard KPIs + 6 financial reports + CSV/XLSX export
│   │   │       ├── tenants/
│   │   │       ├── units/
│   │   │       └── users/              # Profile, security, onboarding checklist
│   │   └── test/                       # Integration, IDOR isolation, & concurrency tests
│   └── web/                            # Next.js 16 App Router (Port 3000)
│       ├── messages/                   # ar.json (default) & en.json
│       └── src/
│           ├── app/
│           │   ├── page.tsx            # Illustrated bilingual homepage + /sitemap.xml + /robots.txt
│           │   ├── about/              # /about (bilingual About Us)
│           │   ├── faq/                # /faq (searchable bilingual FAQ + FAQPage JSON-LD)
│           │   ├── contact/            # /contact (full-stack Contact Us form & receipt)
│           │   ├── pricing/            # /pricing (EGP plans & comparison matrix)
│           │   ├── guide/              # /guide (interactive & printable bilingual user guide)
│           │   ├── (legal)/            # /terms, /privacy, /refund-policy
│           │   ├── (auth)/             # /login, /register, /verify-email, /forgot-password, /reset-password
│           │   ├── handover/[token]/   # Zero-login public tenant handover sign-off view
│           │   └── (dashboard)/        # /dashboard, /properties, /units, /tenants, /leases,
│           │                           # /rent-schedules, /payments, /expenses, /maintenance, /reports,
│           │                           # /notifications, /settings, /billing/return, /billing/invoices/[id]
│           ├── components/
│           │   ├── ui/                 # Base UI (@base-ui/react) shadcn v4 primitives
│           │   ├── brand/              # Eirady geometric emblem & marks
│           │   ├── marketing/          # Public shell, bespoke SVG illustrations, pricing, FAQ, About
│           │   ├── guide/              # Interactive user guide document
│           │   ├── layout/             # Dashboard sidebar, header, notification center, theme/locale
│           │   ├── billing/            # Upgrade dialog, plan banners, pending checkout countdown
│           │   ├── dashboard/
│           │   └── shared/
│           ├── features/               # Per-domain query hooks, forms, schemas (incl. contact/)
│           ├── lib/                    # API client, bilingual marketing/legal content, EGP & Cairo formatters
│           └── types/
├── docs/
│   ├── PROJECT_CONTEXT.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── TECHNICAL_DECISIONS.md
│   └── DEPLOYMENT.md
├── packages/
│   └── shared/                         # Pure TypeScript enums, plan catalog, constants, and API contracts
├── docker-compose.yml
├── docker-compose.prod.yml
├── render.yaml
├── pnpm-workspace.yaml
├── package.json
└── README.md
```

---

## 4. Core Domain Rules & Financial Semantics

### 4.1 Source of Truth Ledger
- **`RentSchedule`**: Contractual expected rent obligation for a specific rental period (`periodStart` to `periodEnd`, `dueDate`, `amountDue`).
- **`Payment`**: Actual rental money received from a tenant under a lease (`Cash`, `InstaPay`, `Bank Transfer`, `Other`).
- **`PaymentAllocation`**: Join ledger assigning money from a `POSTED` `Payment` to one or more `RentSchedule` obligations.
- **`DepositTransaction`**: Dedicated ledger for security deposits (`COLLECTION`, `DEDUCTION`, `REFUND`, `REVERSAL`). **Never mixed with rental income or collected rent.**
- **`Expense`**: Actual money spent at the `Property` or optional `Unit` level (`Maintenance`, `Repairs`, `Utilities`, `Cleaning`, `Property Fees`, `Taxes & Government Fees`, `Other`).

### 4.2 Currency Scope
- **MVP Currency**: `EGP` only across all leases, schedules, payments, deposits, expenses, dashboards, and reports.
- Every monetary table retains an explicit `currency VARCHAR(3) NOT NULL DEFAULT 'EGP'` column so future multi-currency leases require no destructive schema migration.

### 4.3 Occupancy & Lease Lifecycle
- **Derived Unit Occupancy**: A unit's occupancy (`OCCUPIED` vs. `VACANT`) is derived dynamically from whether an `ACTIVE` lease covers the reference date (`today` in `Africa/Cairo`), separate from administrative availability (`ACTIVE`, `MAINTENANCE`, `ARCHIVED`).
- **No Overlapping Active Leases**: Enforced both in application validation and via PostgreSQL `EXCLUDE USING gist (unit_id WITH =, daterange(start_date, end_date, '[]') WITH &&) WHERE (status = 'ACTIVE')`.
- **Automatic Rent Escalation (`الزيادة السنوية`)**: Leases optionally configure `escalationType` (`NONE`, `PERCENT`, `FIXED_AMOUNT`), `escalationValue`, `escalationIntervalMonths` (default `12`), and `escalationRounding` (`NEAREST_1` default, `NEAREST_5`, `NEAREST_10`, or `NONE`). Escalated amounts are computed deterministically inside `buildMonthlyScheduleSpecs` using shared exact integer-piaster math (`packages/shared/src/rent-escalation.ts`) when schedules are generated or extended—no background mutation cron is needed. Manual `RentAmendment` records override rent from `effectiveFromPeriodStart` and rebase subsequent escalation steps cleanly, while the daily notification scan emits idempotent 30-day advance `RENT_ESCALATION_UPCOMING` reminders.
- **Rent Amendments**: `Lease.monthlyRent` cannot be silently overwritten on an active lease. A `RentAmendment` specifies `effectiveFromPeriodStart`, `previousRent`, `newRent`, and `reason`. Historical schedules and any schedule with existing payment allocations remain untouched; only future unallocated schedules on or after `effectiveFromPeriodStart` are recomputed (respecting any active escalation rule).
- **Move-in / Periodic / Move-out Unit Inspections (`توثيق حالة الوحدة`)**: Each lease supports one `MOVE_IN`, one `MOVE_OUT` (enforced via PostgreSQL partial unique index `WHERE type IN ('MOVE_IN', 'MOVE_OUT')`), and unlimited mid-lease `PERIODIC` `UnitInspection` records (`DRAFT` → `FINALIZED`) with checklist items (`InspectionItem`), utility meter readings (electricity, water, gas), prepaid utility cards, key count, multi-photo attachments (`AttachmentEntityType.INSPECTION`), audit-safe revisions/addendums, and zero-login tenant digital sign-off links (`/handover/[token]`). Creating `MOVE_OUT` or `PERIODIC` clones `MOVE_IN` items for 1-to-1 comparison. Finalized inspections and their photos are permanently locked, block lease hard-deletion, and can link to `DepositTransaction.sourceInspectionId` or launch pre-filled maintenance tickets directly from damaged comparison rows. Gated to `Starter+` for mutations while preserving full read-only access on downgrade.
- **Maintenance Tickets (`متابعة الصيانة`)**: Track property-level and unit-level repair issues (`OPEN` → `IN_PROGRESS` → `RESOLVED` | `CANCELED`) with trade categories, priorities, vendor notes, multi-photo attachments (`AttachmentEntityType.MAINTENANCE`), optional vacant-unit `MAINTENANCE` status toggling, and active-lease auto-resolution. Resolving a ticket (`POST /maintenance/:id/resolve`) atomically settles owner-borne, tenant-borne, or `SHARED` costs by creating a linked `Expense` and/or lease `DepositTransaction` (`DEDUCTION`) inside a single database transaction (rolling back completely if held deposit is insufficient). Terminal `RESOLVED` tickets lock their photos against deletion and offer 1-click follow-up ticket creation. Gated to `Starter+` for mutations with soft-downgrade read continuity.
- **Early Lease Termination**: Terminating a lease early preserves all past schedules and any schedule with allocations, while marking future unallocated schedules strictly after the termination date as `VOIDED` (never hard-deleted).

### 4.4 Rent Schedule Generation & Status Derivation
- **Frequency**: Monthly in MVP, idempotent via `UNIQUE (lease_id, period_start)`.
- **Month-End Due Dates**: `dueDay` (`1..31`) clamps cleanly to the last valid calendar day of shorter months (e.g., `31` -> `Feb 28` / `Feb 29` in leap years / `Apr 30`).
- **Statuses**:
  - `VOIDED`: Cancelled future schedule due to early termination or explicit controlled voiding (only allowed when `validAllocatedAmount == 0`).
  - `PAID`: `validAllocatedAmount == amountDue`.
  - `PARTIALLY_PAID`: `0 < validAllocatedAmount < amountDue`. *(Note: When `dueDate < todayCairo`, the unpaid remainder `amountDue - validAllocatedAmount` is flagged overdue and counted in Overdue Rent metrics and reports.)*
  - `OVERDUE`: `validAllocatedAmount == 0` and `dueDate < todayCairo`.
  - `DUE`: `validAllocatedAmount == 0` and `dueDate == todayCairo`.
  - `UPCOMING`: `validAllocatedAmount == 0` and `dueDate > todayCairo`.

### 4.5 Payment Allocation, Advance Credit & Reversals
- **Outstanding Balance Formula**:
  `Outstanding = Schedule.amountDue - SUM(PaymentAllocation.amount WHERE allocation.isReversed = false AND payment.status = 'POSTED')`
- **Allocation Modes**:
  - **FIFO (Default)**: Allocates oldest due first (`ORDER BY due_date ASC, period_start ASC, id ASC`) across unpaid/partially paid schedules of the lease.
  - **Manual**: Landlord explicitly specifies target schedule IDs and amounts on that lease.
- **Unallocated Lease Credit**: Any remainder (`payment.amount - SUM(valid allocations)`) remains as **Unallocated Credit** scoped to that `Lease` and can be allocated later to upcoming/newly generated schedules on the same lease.
- **Immutability & Reversals**: Posted `Payment`, `PaymentAllocation`, `DepositTransaction`, and `Expense` records are never hard-deleted. Reversing requires a non-empty `reversalReason`, flips status to `REVERSED` (marking linked allocations reversed), writes an `AuditLog` entry inside the same transaction, and immediately restores unpaid balances on affected schedules.

### 4.6 Financial Dashboard & Reporting Semantics
Every metric explicitly defines its date basis:
- **Expected Rent (`[from, to]`)**: `SUM(amountDue)` of non-voided `RentSchedule` records with `dueDate` in `[from, to]`.
- **Collected Rent (`[from, to]`)**: `SUM(amount)` of `POSTED` `Payment` records with `paymentDate` in `[from, to]` (excludes `DepositTransaction` records).
- **Outstanding Rent (`asOfDate`)**: `SUM(amountDue - validAllocatedAmount)` of non-voided `RentSchedule` records due on or before `asOfDate` (with full contract outstanding also visible on lease details).
- **Overdue Rent (`todayCairo`)**: `SUM(amountDue - validAllocatedAmount)` of non-voided `RentSchedule` records where `dueDate < todayCairo` and `validAllocatedAmount < amountDue`.
- **Total Expenses (`[from, to]`)**: `SUM(amount)` of `POSTED` `Expense` records with `expenseDate` in `[from, to]`.
- **Net Cash Flow (`[from, to]`)**: `Collected Rent ([from, to]) - Total Expenses ([from, to])`.
- **Collection Rate (`[from, to]`)**: `SUM(validAllocatedAmount on schedules due in [from, to]) / Expected Rent ([from, to])` (0% displayed safely as `0%` / `N/A` when `Expected Rent == 0`).

---

## 5. Non-Negotiable Invariants

1. **Non-Negative Outstanding**: Schedule outstanding balance (`amountDue - validAllocatedAmount`) must never be `< 0`.
2. **Payment Cap**: Total valid allocations for a payment must never exceed `payment.amount`.
3. **Schedule Cap**: Total valid allocations for a schedule must never exceed `schedule.amountDue`.
4. **Reversal Exclusion**: Reversed payments and reversed expenses must never contribute to collected rent, valid allocations, or total expenses.
5. **Deposit Isolation**: Security deposits (`DepositTransaction`) must never contribute to rental income, collected rent, or rent collection rate.
6. **Full Auditability**: Every financial creation, allocation, amendment, and reversal writes an immutable `AuditLog` record inside the same database transaction.
7. **Strict Owner Isolation**: Cross-owner data reads, mutations, or foreign-key links are strictly rejected at both the service layer and database composite foreign-key layer. Never trust a client-supplied `ownerId`.
8. **Soft-Downgrade Ledger Continuity**: Subscription expiry or downgrade to `FREE` must never delete data or block recording rent payments/expenses on existing leases; plan limits (`402 Payment Required`) gate new portfolio expansion and premium exports/branding only.
9. **Verified Idempotent Billing Webhooks**: Subscription activation requires constant-time HMAC signature verification, exact invoice amount/currency matching, and `BillingWebhookEvent` idempotency.

---

## 6. Engineering, Security & UX Conventions

- **Strict Type Safety**: `"strict": true` everywhere; never use `any`. Validate all inputs via DTOs / Zod schemas.
- **Atomic Git Commits**: Commit each coherent unit of work atomically using Conventional Commits (`feat(scope): ...`, `fix(scope): ...`, `test(scope): ...`, `chore(scope): ...`, `docs: ...`) after verifying compilation/tests for that slice.
- **No Floating-Point Money**: Always use PostgreSQL `NUMERIC(14, 2)` and Prisma `Decimal` (`decimal.js`); transmit monetary amounts over JSON as canonical decimal strings (e.g., `"12500.00"`).
- **Date Discipline**: Use `DATE` (`YYYY-MM-DD`) for calendar/contract dates and `TIMESTAMPTZ` (UTC) for system timestamps (`createdAt`, `updatedAt`, `reversedAt`). Default business timezone is `Africa/Cairo`.
- **Arabic-First RTL UX**:
  - Default language is Arabic (`ar`, `dir="rtl"`), with seamless toggle to English (`en`, `dir="ltr"`).
  - Use logical CSS layout classes (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `border-s-*`) exclusively.
  - Format currency consistently for `EGP` with `tabular-nums` alignment.
  - Pair status colors (Green = collected/positive, Red = overdue/negative/reversed, Amber = due/partial, Neutral = upcoming/standard) with icons and explicit text labels.

---

## 7. Definition of Done (Per Feature)

A feature is complete only when:
1. Business requirements and edge cases are implemented cleanly without duplicating backend business rules in the frontend.
2. DTO/Zod validation and strict owner-scoped authorization are enforced.
3. Frontend integrates with real backend APIs and handles loading, empty, error, and success states in both Arabic (RTL) and English (LTR).
4. Unit and integration tests covering happy paths, financial invariants, and cross-owner isolation pass.
5. `tsc --noEmit` and ESLint pass with zero errors.
6. Documentation (`README.md`, `docs/PROJECT_CONTEXT.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/TECHNICAL_DECISIONS.md`, `docs/DEPLOYMENT.md`) remains synchronized.
