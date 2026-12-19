# Project Context — Financial-First Property Management SaaS

## 1. Product Vision & Positioning

- **Positioning**: Financial-First Property Management SaaS for the Egyptian rental market.
- **Core Value Proposition**: *"Know exactly how much rent you should collect, how much you have collected, what remains outstanding, and how much your properties actually generate."*
- **Primary Audience**: Individual landlords in Egypt managing 1–10 rental units who currently rely on spreadsheets, paper notebooks, or WhatsApp messages.
- **Secondary Audience**: Larger private portfolios and small property management offices.
- **MVP Strategy**: Deliver a rock-solid landlord financial & operational SaaS first. Public marketplace listings are intentionally out of MVP scope, while entity boundaries (`Property`, `Unit`, `Tenant`, `User`, `Lease`) remain clean to accommodate future expansion into:
  - Tenant self-service portal & online rent collection (InstaPay / Paymob / Fawry integrations).
  - Public rental marketplace, property search, viewing requests, and featured listings.
  - Maintenance ticketing workflows.
  - Automated WhatsApp/SMS/Email payment reminders.
  - Tiered SaaS subscription plans.

---

## 2. Technology Stack

| Layer | Technology Choices |
| :--- | :--- |
| **Monorepo** | `pnpm` Workspaces (`apps/api`, `apps/web`, `packages/shared`) |
| **Frontend (`apps/web`)** | Next.js (App Router), React, TypeScript (`strict: true`), Tailwind CSS (logical RTL/LTR utilities), `shadcn/ui`, `lucide-react`, TanStack Query, React Hook Form + Zod, `next-intl` (`ar` default RTL, `en` LTR), Recharts, Zustand (only when shared client UI state is genuinely needed) |
| **Backend (`apps/api`)** | NestJS Modular Monolith, TypeScript (`strict: true`), REST API, Swagger / OpenAPI, Prisma ORM, `decimal.js`, Argon2id, `HttpOnly` JWT + Rotating Refresh Tokens, `@nestjs/throttler` |
| **Database & Storage** | PostgreSQL 16 (`NUMERIC(14,2)`, `DATE`, `btree_gist` exclusion constraints, composite owner FKs), S3-compatible object storage (MinIO locally / AWS S3 or Cloudflare R2 in production), Redis 7 + BullMQ (background jobs & rate limiting) |
| **Infrastructure & QA** | Docker & Docker Compose, environment validation via Zod, Vitest/Jest unit tests, Supertest PostgreSQL integration tests, GitHub Actions CI |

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
│   │   │       ├── auth/
│   │   │       ├── users/
│   │   │       ├── mail/               # Swappable SMTP (Nodemailer/Mailpit) & mock email transport
│   │   │       ├── billing/            # SaaS subscriptions, Paymob Intention API & entitlements
│   │   │       ├── properties/
│   │   │       ├── units/
│   │   │       ├── tenants/
│   │   │       ├── leases/             # Contracts, RentAmendments, DepositTransactions
│   │   │       ├── rent-schedules/     # Idempotent obligation generator & status engine
│   │   │       ├── payments/           # FIFO/manual allocations, lease credit, reversals, receipts
│   │   │       ├── expenses/           # Property/unit expenses & reversals
│   │   │       ├── dashboard/          # Scoped KPIs & monthly cash flow series
│   │   │       ├── reports/            # 6 financial reports + CSV/XLSX export
│   │   │       ├── attachments/        # S3/MinIO upload validation & presigned URLs
│   │   │       ├── notifications/      # In-app notifications & reminders
│   │   │       └── audit-logs/         # Immutable financial & security audit log
│   │   └── test/                       # Integration, IDOR isolation, & concurrency tests
│   └── web/                            # Next.js App Router (Port 3000)
│       ├── messages/                   # ar.json (default) & en.json
│       └── src/
│           ├── app/
│           │   ├── (auth)/             # /login, /register, /verify-email
│           │   └── (dashboard)/        # /dashboard, /properties, /units, /tenants, /leases,
│           │                           # /rent-schedules, /payments, /expenses, /reports, /settings
│           ├── components/
│           │   ├── ui/
│           │   ├── layout/
│           │   ├── dashboard/
│           │   ├── properties/
│           │   ├── units/
│           │   ├── tenants/
│           │   ├── leases/
│           │   ├── payments/
│           │   ├── expenses/
│           │   └── reports/
│           ├── features/               # Per-domain query hooks, forms, schemas
│           ├── lib/                    # API client, auth helpers, EGP & Cairo date formatters
│           └── types/
├── packages/
│   └── shared/                         # Pure TypeScript enums, constants, and API contracts
├── docker-compose.yml
├── pnpm-workspace.yaml
├── package.json
├── PROJECT_CONTEXT.md
├── IMPLEMENTATION_PLAN.md
└── TECHNICAL_DECISIONS.md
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
- **Rent Amendments**: `Lease.monthlyRent` cannot be silently overwritten on an active lease. A `RentAmendment` specifies `effectiveFromPeriodStart`, `previousRent`, `newRent`, and `reason`. Historical schedules and any schedule with existing payment allocations remain untouched; only future unallocated schedules on or after `effectiveFromPeriodStart` reflect the amended rent.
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
6. Documentation (`PROJECT_CONTEXT.md`, `IMPLEMENTATION_PLAN.md`, `TECHNICAL_DECISIONS.md`) remains synchronized.
