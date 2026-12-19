# Eirady (`إيرادي`) — Financial-First Property Management SaaS

A production-ready, financial-first **Property Management SaaS** built for individual landlords and small property portfolios in **Egypt** (`EGP`, `Africa/Cairo`, Arabic-first RTL + English LTR).

> **"Know exactly how much rent you should collect, how much you have collected, what remains outstanding, and how much your properties actually generate."**

---

## Architecture Overview

Built as a clean **pnpm Monorepo** using a **Modular Monolith** backend:

```text
apps/
  api/          NestJS 11 REST API + Prisma 6 + PostgreSQL 16 + BullMQ/Redis + S3/RustFS
  web/          Next.js 15 App Router + TypeScript Strict + Tailwind + shadcn/ui + next-intl + Recharts
packages/
  shared/       Shared TypeScript enums, constants, and API DTO contracts
docker/
  postgres/     PostgreSQL init scripts (pms_dev + pms_test)
```

### Core Financial & Security Guarantees
- **Zero Floating-Point Financial Math**: Every monetary value uses PostgreSQL `NUMERIC(14,2)` and `Decimal.js`.
- **Immutable Financial Ledger**: Posted payments, allocations, deposit transactions, and expenses are never hard-deleted — reversals require an audit reason and record full `AuditLog` snapshots.
- **Row-Level Concurrency Locking**: Payment creation and lease-credit allocations acquire `SELECT ... FOR UPDATE` locks inside PostgreSQL transactions to prevent double-allocation races.
- **Isolated Security Deposits**: `DepositTransaction` records (`COLLECTION`, `DEDUCTION`, `REFUND`) are strictly excluded from rental income and cash collection reports.
- **Lease-Derived Occupancy**: Unit occupancy (`OCCUPIED` / `VACANT`) is computed deterministically from active lease contracts and dates, backed by PostgreSQL `btree_gist` overlap exclusion constraints.
- **Strict Owner Isolation**: Every query and mutation scopes to the authenticated landlord (`@CurrentUser()`), reinforced by composite `(id, owner_id)` database foreign keys.
- **Tiered Micro-SaaS Subscriptions & Paymob Billing (`EGP`)**: 4 plans (`Free`, `Starter 149 EGP`, `Pro 349 EGP`, `Business 799 EGP`) with a 14-day free Pro trial, soft-downgrade HTTP 402 entitlement enforcement, Paymob Unified Checkout Intention API (Cards, Wallets, Fawry), SHA-512 HMAC webhook verification, custom receipt branding, and printable invoices.
- **Bilingual Arabic RTL & English LTR**: Arabic (`Alexandria`) default with instant switch to English (`Plus Jakarta Sans`), Light/Dark mode, localized Zod + API validation errors, and Egyptian Arabic (`arEG`) calendar pickers.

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
> Note: Local PostgreSQL is mapped to host port **`5433`** (`pms_dev` and `pms_test`) to avoid colliding with existing local Postgres instances on `5432`.

### 2. Start Infrastructure (PostgreSQL 16, Redis 7, RustFS S3, Mailpit)
```bash
pnpm docker:up
```
> Mailpit captures local SMTP emails (`localhost:1025`) with a web inbox at `http://localhost:8025` for testing account email verification.

### 3. Install Dependencies, Migrate & Seed Demo Portfolio
```bash
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

**Seeded Demo Landlord Accounts** (Password: `Password#2026`):
- Arabic (RTL): `ahmed.mansour@eirady.eg`
- English (LTR): `sara.elshafei@eirady.eg`

### 4. Start API & Web Apps
```bash
pnpm dev
```
- **Web Dashboard**: `http://localhost:3000`
- **REST API**: `http://localhost:4000/api/v1`
- **Swagger / OpenAPI**: `http://localhost:4000/api/docs`
- **Health Readiness**: `http://localhost:4000/api/v1/health`
- **Local Email Inbox (Mailpit)**: `http://localhost:8025`
- **Prisma Studio**: `pnpm db:studio` (`http://localhost:5555`)

---

## Testing & Quality Checks

```bash
pnpm typecheck     # Strict TypeScript check across shared, api, web
pnpm lint          # ESLint across all packages (zero warnings policy)
pnpm test          # Backend domain unit tests (18 suites, 100 tests)
pnpm test:e2e      # PostgreSQL + S3 E2E suites (6 suites incl. billing, concurrency & exports)
pnpm build         # Full production build across shared, api, web
```

> Ensure Docker services are running and migrations are applied to `pms_test` before running `pnpm test:e2e`:
> ```bash
> DATABASE_URL="postgresql://pms_user:pms_dev_password@localhost:5433/pms_test?schema=public" pnpm --filter @pms/api prisma:deploy
> ```

---

## Background Jobs (Notifications Worker)

The API includes a BullMQ + Redis worker (`NotificationsWorkerService`) that schedules a daily **`07:00 Africa/Cairo`** scan generating deduplicated bilingual in-app alerts (`RENT_DUE_SOON`, `RENT_DUE_TODAY`, `RENT_OVERDUE`) displayed in the top-header Notification Center.
- Control via `ENABLE_NOTIFICATIONS_WORKER=true|false` (automatically disabled in `NODE_ENV=test`).
- Landlords can also trigger an idempotent on-demand scan via `POST /api/v1/notifications/scan`.

---

## Production Deployment (Docker Compose)

1. Create a production `.env.prod` file from `.env.example` with strong 32+ character `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET`, production `POSTGRES_PASSWORD`, `S3_ACCESS_KEY` / `S3_SECRET_KEY`, `CORS_ORIGIN`, and `NEXT_PUBLIC_API_URL`.
2. Build and launch the full stack:
```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
```
The API container automatically executes `prisma migrate deploy` on boot, enables graceful shutdown hooks (`SIGTERM`), exposes `/api/v1/health`, and disables Swagger in `NODE_ENV=production`.

---

## Documentation
- [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) — Product positioning, domain rules, and invariants
- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) — Milestone tracker (Phases 0–5)
- [TECHNICAL_DECISIONS.md](./TECHNICAL_DECISIONS.md) — Architecture Decision Records (ADRs)
