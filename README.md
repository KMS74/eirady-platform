# Eirady (`إيرادي`) — Financial-First Rental & Property Management Platform

**Eirady (`إيرادي`)** is a production-ready, financial-first rental & property management SaaS built for individual landlords and private property portfolios in **Egypt** (`EGP`, `Africa/Cairo`, Arabic-first RTL + English LTR).

> **"Know exactly how much rent you should collect, how much you have collected, what remains outstanding, and how much your properties actually generate."**

---

## Architecture Overview

Built as a clean **pnpm Monorepo** pairing a **NestJS Modular Monolith** backend with a **Next.js 16** frontend:

```text
apps/
  api/          NestJS 11 REST API + Prisma 6.5 + PostgreSQL 16 + BullMQ/Redis + S3/RustFS
  web/          Next.js 16.5 (App Router, Cache Components + PPR) + React 19 + TypeScript Strict
                Tailwind CSS v4 + shadcn/ui (base-nova / @base-ui/react) + next-intl + Recharts
packages/
  shared/       Shared TypeScript enums, EGP plan catalog, constants, and API DTO contracts
docs/
  *.md          Product context, phased roadmap, ADRs, and production deployment runbook
docker/
  postgres/     PostgreSQL init scripts (eirady_dev + eirady_test)
```

### Core Financial, Product & Security Guarantees
- **Zero Floating-Point Financial Math**: Every monetary value uses PostgreSQL `NUMERIC(14,2)` and `Decimal.js`, serialized as canonical decimal strings.
- **Immutable Financial Ledger**: Posted payments, allocations, deposit transactions, and expenses are never hard-deleted — reversals require an audit reason and record full `AuditLog` snapshots.
- **Row-Level Concurrency Locking**: Payment creation and lease-credit allocations acquire `SELECT ... FOR UPDATE` locks inside PostgreSQL transactions to prevent double-allocation races.
- **Automatic Oldest-First (FIFO) & Manual Allocations**: Partial payments, lump-sum transfers, and advance overpayments split cleanly across open schedules while storing surplus as lease-scoped credit.
- **Automatic Annual & Periodic Rent Escalation (`الزيادة السنوية`)**: Configurable percentage (`%`) or fixed EGP increases on multi-year leases with Egyptian rounding (`NEAREST_1`, `NEAREST_5`, `NEAREST_10`, or exact), live step previews powered by shared exact integer-piaster math (`@eirady/shared`), clean rebasing on manual `RentAmendment` records, and 30-day advance `RENT_ESCALATION_UPCOMING` alerts.
- **Move-in / Periodic / Move-out Unit Inspections (`توثيق حالة الوحدة`)**: Mobile-friendly handover checklists (9 Egyptian rental areas, furnished presets, custom items, and unit checklist memory), electricity/water/gas meters & prepaid utility cards, client-side compressed multi-photo uploads (`INSPECTION`), immutable `FINALIZED` locking with audit-safe revisions & addendums, zero-login WhatsApp tenant digital sign-off (`/handover/[token]`), unlimited mid-lease `PERIODIC` inspections, side-by-side before/after comparison, printable PDF sheets, and 1-click linking to `DepositTransaction` deductions or Maintenance Tickets (`Starter+`, with read-only soft-downgrade continuity).
- **Maintenance Tickets (`متابعة الصيانة`)**: Property- and unit-level repair tracking (`OPEN` → `IN_PROGRESS` → `RESOLVED` | `CANCELED`) with categories, priorities, vendor details, photo attachments (`MAINTENANCE`), active-lease auto-resolution, optional vacant-unit `MAINTENANCE` status toggle, 1-click launch from damaged Move-Out comparison rows, and atomic settlement on resolution into a linked `Expense` and/or lease `DepositTransaction` (`DEDUCTION`) (`Starter+`, with read-only soft-downgrade continuity).
- **Isolated Security Deposits**: `DepositTransaction` records (`COLLECTION`, `DEDUCTION`, `REFUND`, `REVERSAL`) are strictly excluded from rental income, cash collection, and net profit reports.
- **Lease-Derived Occupancy**: Unit occupancy (`OCCUPIED` / `VACANT`) is derived deterministically from active lease dates, backed by PostgreSQL `btree_gist` overlap exclusion constraints.
- **Strict Owner Isolation**: Every query and mutation scopes to the authenticated landlord (`@CurrentOwner()`), reinforced by composite `(id, owner_id)` database foreign keys.
- **Tiered Micro-SaaS Subscriptions & Paymob Billing (`EGP`)**: 4 plans (`Free`, `Starter 149 EGP`, `Pro 349 EGP`, `Business 799 EGP`) with a 14-day free Pro trial, soft-downgrade HTTP `402` enforcement, Paymob Unified Checkout Intention API (Cards, Mobile Wallets, Fawry), SHA-512 HMAC webhook verification, sandbox pilot mode, custom receipt branding, and printable invoices.
- **Account Lifecycle & Data Rights**: Mandatory POST-verified email registration, anti-enumeration password recovery, dashboard onboarding checklist, one-click ZIP data export (Excel-safe UTF-8 BOM CSVs + signed attachment links), and 14-day grace account deletion.
- **Public Website & Full-Stack Contact Us**: Simplified bilingual homepage with custom Eirady SVG illustrations, `/pricing`, `/about`, searchable `/faq` (`FAQPage` JSON-LD), `/guide` (interactive + Arabic/English PDFs), legal pages (`/terms`, `/privacy`, `/refund-policy`), static `/sitemap.xml` & `/robots.txt`, and a full-stack `/contact` workflow (`POST /api/v1/contact`) with PostgreSQL persistence (`contact_inquiries`), throttling, anti-spam honeypot, `Reply-To` owner alerts, and localized confirmation receipts (`IRD-YYYY-XXXXXX`).
- **Bilingual Arabic RTL & English LTR**: Arabic (`Noto Sans Arabic`) default with instant switch to English (`Plus Jakarta Sans`) and `JetBrains Mono` (`tabular-nums`), Light/Dark mode, Base UI global `DirectionProvider`, and Egyptian Arabic (`arEG`) calendar pickers.

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js** `>= 22`
- **pnpm** `11.13.1` (`corepack enable`)
- **Docker & Docker Compose**

### 1. Configure Environment
```bash
cp .env.example .env
cp .env.example apps/api/.env
```
> - Local PostgreSQL is mapped to host port **`5433`** (`eirady_dev` and `eirady_test`) to avoid colliding with local Postgres instances on `5432`.
> - For real inbox testing (email verification, password reset, and Contact Us), configure SMTP credentials in `.env` and `apps/api/.env` (Gmail App Password on `smtp.gmail.com:465`, Brevo, or Resend) plus `CONTACT_RECIPIENT_EMAIL`. Or leave the default Mailpit local trap (`localhost:1025`, web UI at `http://localhost:8025`).

### 2. Start Infrastructure (PostgreSQL 16, Redis 7, RustFS S3, Mailpit)
```bash
pnpm docker:up
```

### 3. Install Dependencies, Migrate & Seed Demo Portfolio
```bash
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

**Seeded Demo Landlord Accounts** (Password: `Password#2026`):
- Account 1 (Cairo Residential & Retail — Active Pro): `karim.hassan@eirady.eg`
- Account 2 (Commercial Offices & Villas — Pro Trial): `nadia.farouk@eirady.eg`

### 4. Start API & Web Apps
```bash
pnpm dev
```
- **Web App (Public & Dashboard)**: `http://localhost:3000`
- **REST API**: `http://localhost:4000/api/v1`
- **Swagger / OpenAPI**: `http://localhost:4000/api/docs`
- **Health Probes**: `http://localhost:4000/api/v1/health/live` & `/health/ready`
- **Local Email Inbox (Mailpit)**: `http://localhost:8025`
- **Prisma Studio**: `pnpm db:studio` (`http://localhost:5555`)

---

## Testing, Operations & Quality Checks

```bash
pnpm typecheck     # Strict TypeScript check across shared, api, web
pnpm lint          # ESLint across all packages
pnpm test          # Backend unit tests (41 suites, 208 tests)
pnpm test:e2e      # Backend PostgreSQL + S3 E2E suites (9 suites incl. maintenance, inspections, billing & concurrency)
pnpm test:e2e:web  # Playwright Chromium browser E2E suites (Unit Inspections + Periodic Inspections & Maintenance Tickets)
pnpm build         # Full production build across shared, api, web
```

**Utility Scripts:**
```bash
pnpm --filter @eirady/api mail:test -- you@example.com   # Verify live SMTP auth & delivery
pnpm billing:reset-trial                               # Reset a user's trial window (dev/pilot)
```

> Ensure Docker services are running and migrations are applied to `eirady_test` before running `pnpm test:e2e`:
> ```bash
> DATABASE_URL="postgresql://eirady_user:eirady_dev_password@localhost:5433/eirady_test?schema=public" pnpm --filter @eirady/api prisma:deploy
> ```

---

## Background Jobs & Cron

The API includes BullMQ + Redis workers (`NotificationsWorkerService`, `BillingWorkerService`, `EmailDispatchService`) scheduling daily **`Africa/Cairo`** rent alerts, subscription lifecycle transitions, trial/renewal reminders, and scheduled account deletions.
- Control via `ENABLE_NOTIFICATIONS_WORKER=true|false` (automatically disabled in `NODE_ENV=test`).
- For serverless hosting without Redis (e.g., Vercel Serverless API), set `ENABLE_NOTIFICATIONS_WORKER=false` and trigger `POST /api/v1/internal/cron/daily` via `CRON_SECRET`.
- Landlords can also trigger an idempotent on-demand alert scan via `POST /api/v1/notifications/scan`.

---

## Production Deployment

- **Cloud Runbook (Vercel + Render / Vercel Serverless + Neon + Upstash + Backblaze B2 + Paymob)**: See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).
- **Docker Compose**:
  1. Create a production `.env.prod` file from `.env.example` with strong 32+ character `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`, production PostgreSQL/S3/SMTP/Paymob secrets, `CONTACT_RECIPIENT_EMAIL`, `CORS_ORIGIN`, and `NEXT_PUBLIC_API_URL`.
  2. Build and launch:
     ```bash
     docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
     ```
  The API container executes `prisma migrate deploy` on boot (when `RUN_MIGRATIONS_ON_BOOT=true`), enables graceful shutdown hooks (`SIGTERM`), exposes `/api/v1/health/live` & `/health/ready`, and disables Swagger in `NODE_ENV=production`.

---

## Documentation

All architecture, planning, decision records, and deployment guides live in [`docs/`](./docs/):

- [docs/PROJECT_CONTEXT.md](./docs/PROJECT_CONTEXT.md) — Product positioning, stack, monorepo structure, domain rules, and financial invariants
- [docs/IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) — Milestone delivery tracker (Phases 0–8)
- [docs/TECHNICAL_DECISIONS.md](./docs/TECHNICAL_DECISIONS.md) — Architecture Decision Records (`ADR-001` through `ADR-022`)
- [docs/owner_ops_features_plan.md](./docs/owner_ops_features_plan.md) — Phased spec for Annual Rent Escalation, Move-in/Move-out & Periodic Inspections, and Maintenance Tickets (all 3 phases implemented)
- [docs/product_enhancements_backlog.md](./docs/product_enhancements_backlog.md) — Prioritized product backlog & Egyptian-market roadmap
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Production deployment runbook, environment matrix, rollback, and zero-card serverless option
