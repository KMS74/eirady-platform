# Implementation Plan — Property Management SaaS

This document tracks incremental delivery across **Phase 0** through **Phase 8**. No milestone is marked `[x]` until its backend validation, authorization, frontend integration, strict TypeScript/ESLint checks, and automated unit/integration tests pass.

---

## Milestone Overview

| Phase | Name | Status | Primary Focus |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Repository Inspection & Planning | **Completed** | Toolchain audit, target architecture, Git init, core docs (`docs/PROJECT_CONTEXT.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/TECHNICAL_DECISIONS.md`) |
| **Phase 1** | Foundation & Core Entities | **Completed** | Monorepo scaffolding, Docker Compose, Prisma schema + SQL constraints, Auth, User Settings (`ar`/`en`), Properties, Units, Tenants CRUD |
| **Phase 2** | Rental Domain | **Completed** | Leases lifecycle, overlap exclusion (`btree_gist`), contract attachments, `RentAmendment`, `DepositTransaction` ledger, idempotent `RentSchedule` engine |
| **Phase 3** | Financial Domain | **Completed** | Payments (`Cash`, `InstaPay`, `Bank Transfer`, `Other`), FIFO & manual `PaymentAllocation` engine, lease credit, receipts, reversals, Expenses, `AuditLog` |
| **Phase 4** | Financial Dashboard & Reports | **Completed** | 11-metric Financial Dashboard, Recharts cash-flow visualizations, 6 filtered Financial Reports, CSV & Excel (`.xlsx`) exports |
| **Phase 5** | Production Readiness | **Completed** | Security & IDOR audit, BullMQ scheduled status/notification worker, rate-limiting hardening, OpenAPI polish, Docker deployment & CI pipeline |
| **Phase 6** | Micro-SaaS Subscriptions & Billing | **Completed** | Tiered EGP plans (`FREE`/`STARTER`/`PRO`/`BUSINESS`), 14-day Pro trial, Paymob Intention API + SHA-512 HMAC webhooks, soft-downgrade HTTP 402 limits, `/pricing`, legal compliance pages, Billing Settings & printable invoices |
| **Phase 6.1** | Email Verification on Signup | **Completed** | Strict email verification gate (`emailVerifiedAt`, single-use SHA-256 `EmailVerificationToken`), `MailModule` (Nodemailer SMTP + Mailpit + in-memory `MockMailTransport`), `/verify-email` flow, unverified login recovery, and anti-enumeration resend |
| **Phase 7** | Launch Readiness | **Completed** | Password recovery, lifecycle/billing email dedupe dispatcher, ZIP data export & 14-day account deletion grace, onboarding checklist, Sentry & health probes, production deployment (`render.yaml`, `docs/DEPLOYMENT.md`) & Phase 7 E2E suite |
| **Phase 8** | Modernization, Public Website & Contact Us | **Completed** | Next.js 16 Cache Components + PPR, MVP sandbox billing pilot & Vercel serverless API adapter, mobile responsiveness pass, Tailwind CSS v4 + shadcn/ui v4 Base UI migration, SVG-illustrated homepage redesign, `/about`, `/faq`, SEO routes, and full-stack `/contact` |

---

## Phase 0 — Repository Inspection and Planning

- [x] Inspect workspace contents, local Node/pnpm/Docker/Git toolchain, and port availability (`3000`, `4000`, `5432`, `6379`, `9000`, `9001`).
- [x] Align on foundational domain decisions (EGP-only MVP aggregations with future-proof `currency` columns, dedicated `DepositTransaction` ledger, lease-scoped advance payment credit).
- [x] Initialize Git repository (`main`) and root `.gitignore`.
- [x] Create `PROJECT_CONTEXT.md` encoding domain semantics, invariants, and architecture standards.
- [x] Create `IMPLEMENTATION_PLAN.md` defining phased milestones and acceptance gates.
- [x] Create `TECHNICAL_DECISIONS.md` capturing Architecture Decision Records (ADRs).

**Phase 0 Exit Gate**: User review and approval of the repository baseline before scaffolding Phase 1.

---

## Phase 1 — Foundation & Core Entities

### 1.1 Monorepo & Infrastructure Setup
- [x] Configure `pnpm-workspace.yaml`, root `package.json` scripts (`dev`, `build`, `lint`, `typecheck`, `test`), shared `tsconfig.base.json` (`"strict": true`, no implicit `any`), and ESLint/Prettier config.
- [x] Create `docker-compose.yml` with health-checked services:
  - PostgreSQL 16 (`5433:5432`, with `pms_dev` and `pms_test` databases)
  - Redis 7 (`6379`)
  - RustFS S3-compatible object storage (`9000` API / `9001` Console)
- [x] Create `.env.example` and Zod-validated environment loaders for `apps/api` and `apps/web`.
- [x] Scaffold `packages/shared` (enums, locale/currency constants, error codes, shared DTO interfaces).
- [x] Scaffold `apps/api` (NestJS modular monolith, global `ValidationPipe`, centralized exception filter, Swagger/OpenAPI at `/api/docs`, CORS, cookie parser).
- [x] Scaffold `apps/web` (Next.js App Router, Tailwind CSS logical RTL setup, `shadcn/ui` primitives, `next-intl` with Arabic `ar` default RTL and English `en` LTR, TanStack Query provider, centralized typed API client).

### 1.2 Database Schema & Constraints
- [x] Author initial `apps/api/prisma/schema.prisma` for all core entities (`User`, `RefreshToken`, `Property`, `Unit`, `Tenant`, `Lease`, `RentAmendment`, `RentSchedule`, `Payment`, `PaymentAllocation`, `DepositTransaction`, `Expense`, `Attachment`, `Notification`, `AuditLog`) using UUID primary keys, `Decimal(14, 2)` money columns, `DATE` calendar columns, and composite `(id, ownerId)` unique keys + composite foreign keys.
- [x] Author custom SQL migration adding:
  - `CREATE EXTENSION IF NOT EXISTS btree_gist;`
  - Active lease non-overlap exclusion constraint on `leases`.
  - Positivity and date-order `CHECK` constraints across financial tables.

### 1.3 Authentication & User Management (`AuthModule`, `UsersModule`)
- [x] Registration, login, token refresh, and logout endpoints using Argon2id password hashing and `HttpOnly` JWT Access + rotating Refresh Token cookies.
- [x] Rate limiting (`@nestjs/throttler`) on `/auth/register`, `/auth/login`, and `/auth/refresh`.
- [x] User profile & account settings endpoints + UI (`fullName`, `phone`, `preferredLanguage` default `'ar'`, `timezone` default `'Africa/Cairo'`, password change).
- [x] Auth pages (`/login`, `/register`) and protected `(dashboard)` shell (responsive RTL/LTR Sidebar, Top Header, language switcher, user menu).

### 1.4 Properties, Units & Tenants CRUD (`PropertiesModule`, `UnitsModule`, `TenantsModule`)
- [x] **Properties**: Create, list/filter, view details (units list + real `Decimal` financial summary rollups), edit, and archive/restore (`ACTIVE`, `ARCHIVED`).
- [x] **Units**: Create multiple units per property, edit details (`unitNumber`, `floor`, `type`, `area`, `notes`, `administrativeStatus`), view unit lease history, and compute real-time occupancy (`OCCUPIED` vs. `VACANT`) from active lease dates.
- [x] **Tenants**: Create, edit, list/search (`fullName`, `phone`, `email`, `notes`), and view tenant profile shell (leases, active lease counts, batched `Decimal` outstanding balance).

### 1.5 Phase 1 Testing & Verification
- [x] Unit tests for auth token hashing/rotation, `Africa/Cairo` calendar date boundaries, and derived unit occupancy logic (`11/11` passing).
- [x] Integration tests verifying registration/login/refresh-replay flow, CRUD validation, `btree_gist` overlap exclusion, and strict owner-level data isolation (`2/2` E2E suites passing against PostgreSQL 16).

---

## Phase 2 — Rental Domain

### 2.1 Attachments Infrastructure (`AttachmentsModule`)
- [x] S3/RustFS storage adapter supporting magic-byte & MIME validation (`PDF`, `JPEG`, `PNG`, `WEBP`, max 10 MB), owner-namespaced keys (`owners/{ownerId}/...`), `Attachment` metadata table, and short-lived presigned download URLs.

### 2.2 Lease Management (`LeasesModule`)
- [x] Create lease assigning a `Tenant` to a `Unit` (`startDate`, `endDate`, `monthlyRent`, `dueDay`, `securityDeposit`, `currency = 'EGP'`, optional contract attachment, `DRAFT` / `ACTIVE` / `EXPIRED` / `TERMINATED`).
- [x] Enforce non-overlapping `ACTIVE` leases per unit in service validation and verify PostgreSQL `btree_gist` exclusion constraint handling (returning clean domain error `409 Conflict`).
- [x] Early termination workflow: record `terminatedAt` date & reason, preserve historical/allocated schedules, and transition future unallocated schedules after termination date to `VOIDED`.
- [x] Explicit **Rent Amendment** workflow (`RentAmendment`): record `effectiveFromPeriodStart`, `previousRent`, `newRent`, and `reason`; audit change; update only future unallocated schedules from effective date forward without mutating historical or allocated schedules.

### 2.3 Security Deposit Ledger (`DepositTransaction`)
- [x] Record deposit `COLLECTION`, `DEDUCTION`, `REFUND`, and `REVERSAL` transactions linked to a `Lease` with `AuditLog` entries and over-refund/over-deduction protection.
- [x] Display lease deposit balance summary (`Agreed Deposit`, `Collected`, `Deducted`, `Refunded`, `Held Balance`) on the Lease detail view.

### 2.4 Rent Schedule Engine (`RentSchedulesModule`)
- [x] Idempotent monthly schedule generator from `Lease.startDate` through `Lease.endDate` with month-end `dueDay` clamping (`28`/`29`/`30`/`31`).
- [x] Deterministic status calculation (`UPCOMING`, `DUE`, `PARTIALLY_PAID`, `PAID`, `OVERDUE`, `VOIDED`) relative to `Africa/Cairo` calendar date, including overdue remainder tracking on past-due `PARTIALLY_PAID` schedules.
- [x] Schedule review UI (`/rent-schedules` and lease detail tab) with status/date/overdue-only filters and controlled audited adjustment/void capabilities.

### 2.5 Phase 2 Testing & Verification
- [x] Unit tests for magic-byte file validation, schedule generation across standard months, 30-day months, non-leap Februaries, leap-year Februaries, mid-month starts, rent amendments, and deposit ledger summaries (`18/18` passing).
- [x] Integration tests for real S3 contract upload/spoofing rejection, overlapping active lease rejection, cross-owner isolation, deposit ledger isolation from rental income, early termination schedule voiding, and idempotent re-generation (`2/2` E2E suites passing).

---

## Phase 3 — Financial Domain

### 3.1 Audit Logging (`AuditLogsModule`)
- [x] Transactional `AuditLogsService` recording `ownerId`, `actorUserId`, `entityType`, `entityId`, `action`, `beforeSnapshot`, `afterSnapshot`, `reason`, and `createdAt` inside the caller's Prisma transaction.

### 3.2 Payments & Allocation Engine (`PaymentsModule`)
- [x] Record received rent payments (`Cash`, `InstaPay`, `Bank Transfer`, `Other`, `amount`, `paymentDate`, `referenceNumber`, `notes`, optional receipt attachment, `idempotencyKey`).
- [x] Transactional allocation engine with `SELECT ... FOR UPDATE` row locking on lease and `RentSchedule` rows:
  - **FIFO allocation** (oldest `dueDate` first).
  - **Manual allocation** across landlord-selected schedules of the lease.
  - **Partial payments** & **multi-schedule lump-sum payments**.
  - **Advance payments / Unallocated Lease Credit** storage and dedicated `allocate` endpoint + UI dialog to apply existing lease credit to upcoming schedules.
- [x] Payment reversal endpoint + confirmation modal (`reason` required; marks payment & allocations reversed, restores schedule outstanding balances, records `AuditLog`).
- [x] Printable & WhatsApp-shareable Arabic/English payment receipt view (`/payments/[id]/receipt`).

### 3.3 Expenses Management (`ExpensesModule`)
- [x] Record property-level or unit-level expenses across the 7 standard categories (`Maintenance`, `Repairs`, `Utilities`, `Cleaning`, `Property Fees`, `Taxes & Government Fees`, `Other`) with `expenseDate`, `paymentMethod`, `vendor`, `description`, `idempotencyKey`, and optional invoice attachment.
- [x] Expense filtering, history table, and mandatory-reason expense reversal with `AuditLog` trail.

### 3.4 Phase 3 Testing & Verification
- [x] Exhaustive unit tests for `Decimal` allocation math: exact settlement, partial payment, lump-sum multi-month payment, overpayment creating lease credit, manual allocation, and over-allocation rejections (`24/24` passing).
- [x] Integration & concurrency tests (`Promise.all` parallel `MANUAL` & `FIFO` payment allocations targeting the same schedule) verifying all 7 financial invariants hold under concurrent load (`3/3` PostgreSQL E2E suites passing).

---

## Phase 4 — Financial Dashboard and Reports

### 4.1 Financial-First Dashboard (`ReportsModule` & `/dashboard`)
- [x] Date-range selector (Current Month, Last Month, Quarter, Year-to-Date, Custom Range in `Africa/Cairo`) with explicit metric tooltips.
- [x] 11 KPI summary cards: Total Properties, Total Units, Occupied Units, Vacant Units, Expected Rent, Collected Rent, Outstanding Rent, Overdue Rent, Total Expenses, Net Cash Flow, Collection Rate.
- [x] Interactive Recharts visualizations (RTL-compatible): Monthly Income vs. Expenses chart and Net Cash Flow trend chart.
- [x] Actionable operational widgets: Overdue Payments queue (with 1-click "Record Payment" action), Upcoming Rent Obligations (next 30 days), Recent Payments feed, and Property-level Financial Summary table.

### 4.2 Financial Reports & Exports (`ReportsModule` & `/reports`)
- [x] Six dedicated reports with filtering by Date Range / As-Of Date, Property, Unit, Tenant, Payment Status, Payment Method, and Expense Category:
  1. Rent Collection Report
  2. Outstanding Balances Report
  3. Overdue Rent Report
  4. Expenses Report (with category share breakdown)
  5. Property Profitability Report
  6. Monthly Cash Flow Report (with monthly chart)
- [x] Server-generated **CSV** (UTF-8 BOM so Arabic renders cleanly in Microsoft Excel + formula-injection neutralization) and **Excel (`.xlsx`)** exports respecting active filters and strict owner scoping.

### 4.3 Phase 4 Testing & Verification
- [x] Unit (`28/28` passing) and PostgreSQL E2E reconciliation tests (`4/4` suites passing) reconciling every report and all 11 dashboard KPIs against deterministic ledger fixtures (verifying reversed payments, reversed expenses, voided schedules, and security deposits never skew rental totals, cross-owner isolation, and CSV/XLSX exports).

---

## Phase 5 — Production Readiness

- [x] **Background Jobs & Notifications**: Configured BullMQ + Redis daily `07:00 Africa/Cairo` cron worker (`NotificationsWorkerService`) + idempotent `NotificationsModule` generating bilingual alerts (`RENT_DUE_SOON`, `RENT_DUE_TODAY`, `RENT_OVERDUE`), plus top-header `NotificationCenter` UI with unread badge, mark-read, and on-demand refresh.
- [x] **Security & Performance Audit**: Verified SQL index coverage on `(owner_id, is_voided, due_date)`, `(owner_id, status, payment_date)`, `(owner_id, status, expense_date)`, and `(owner_id, read_at, created_at)`; added structured HTTP request logging with `X-Request-Id` correlation, graceful shutdown hooks (`SIGTERM`), production Swagger gating, `helmet`, CORS, `HttpOnly` cookies, rate limiting, and Phase 5 E2E IDOR/security verification (`5/5` E2E suites passing).
- [x] **Realistic Demo Seed (`prisma/seed.ts`)**: Idempotent Egyptian landlord seed (`ahmed.mansour@eirady.eg` / `sara.elshafei@eirady.eg`, password `Password#2026`) covering Maadi, Nasr City, and Mohandessin properties, units, leases, InstaPay/Cash payments, partial arrears, and expenses.
- [x] **Deployment & CI**: Multi-stage non-root `Dockerfile`s for `apps/api` and `apps/web` (standalone Next.js), `docker-compose.prod.yml`, `.dockerignore`, GitHub Actions CI workflow (`.github/workflows/ci.yml`), and complete setup/operations `README.md`.

---

## Phase 6 — Micro-SaaS Subscriptions, Paymob Billing & Entitlements

### 6.1 Shared Plan Catalog & Database Layer
- [x] Single-source-of-truth plan catalog (`packages/shared/src/plans.ts`) defining `FREE` (0 EGP, 3 units, 1 property, 200 MB), `STARTER` (149/1,490 EGP, 15 units, 5 properties, 2 GB), `PRO` (349/3,490 EGP, 50 units, unlimited properties, 10 GB), and `BUSINESS` (799/7,990 EGP, 200 units, unlimited properties, 50 GB), plus 14-day Pro trial and 3-day grace window.
- [x] Prisma models (`Subscription`, `BillingInvoice`, `BillingWebhookEvent`, and `User.businessName`) with composite `(id, owner_id)` tenant constraints, financial positivity checks, and migration backfill granting existing users a 14-day Pro trial.

### 6.2 Billing Engine, Paymob Gateway & Entitlement Enforcement (`BillingModule`)
- [x] Pure subscription state engine (`subscription-state.ts`): deterministic real-time `resolveEffectivePlan`, stacked early renewals (zero lost days), prorated mid-cycle upgrade credits, 3-day grace window, and daily `06:30 Africa/Cairo` lifecycle transitions & reminders.
- [x] Swappable `BillingProvider` interface with `PaymobBillingProvider` (Paymob Egypt Unified Checkout Intention API supporting Cards, Mobile Wallets, and Fawry/Kiosks) and `MockBillingProvider` (non-production local/E2E sandbox).
- [x] Constant-time 20-field lexicographical SHA-512 HMAC verification (`paymob-hmac.ts`), strict invoice amount/currency matching, and `BillingWebhookEvent` idempotency.
- [x] Soft-downgrade HTTP 402 enforcement (`PLAN_LIMIT_REACHED`, `FEATURE_NOT_IN_PLAN`) across Properties (create/restore checks both property and unit caps), Units (create/duplicate/unarchive + archived-property guard), Leases (`create` and `activate` check both property and unit caps, while `endDate` extension stays permitted on existing active leases), Attachments (storage cap + safe `DELETE /attachments/:id` for unlinked/`DRAFT` files), and `@RequiresFeature` Report gates — excluding units inside archived properties from active quota so downsizing cleanly unlocks Free limits while preserving read access and payment/expense recording on existing leases.
- [x] Tier-aware receipt branding: custom `businessName` on paid plans vs. viral `"Powered by Eirady"` badge on Free receipts.

### 6.3 Public Marketing, Legal Compliance & In-App Billing Workspace
- [x] Public `/pricing` page (Monthly/Annual EGP switcher, Egyptian payment rails strip, 3-group comparison ledger table, and FAQ), home page pricing & roadmap sections, and bilingual legal pages (`/terms`, `/privacy`, `/refund-policy`) required for Paymob merchant onboarding.
- [x] Tabbed `/settings` workspace with `BillingSettings` (plan summary, cancel/resume with dynamic over-Free warning, usage progress bars with over-limit states, checkout selector, invoice history), `PortfolioLimitBanner` across portfolio pages, global 402 `UpgradeDialog` (incl. report exports & attachment uploads), `SubscriptionBanner`, sidebar plan card, `/billing/return`, and printable `/billing/invoices/[id]`.
- [x] Unit tests (`subscription-state.spec.ts`, `paymob-hmac.spec.ts`, `entitlements.service.spec.ts`, `auth.service.spec.ts`) and PostgreSQL E2E suite (`phase6-billing.e2e-spec.ts`) covering trial provisioning, soft downgrades, multi-property downsizing & draft lease gating, 402 payloads, HMAC tampering rejections, amount mismatch rejections, webhook replay idempotency, prorated upgrades, attachment cleanup, and cross-owner IDOR isolation.

---

## Email Verification on Account Registration

- [x] **Schema & Migration (`20261217210000_add_email_verification`)**: Added `User.emailVerifiedAt` (with migration backfill for existing accounts) and `EmailVerificationToken` storing SHA-256 token hashes, expiry, single-use `usedAt`, and `revokedAt`.
- [x] **Mail Infrastructure (`MailModule`)**: Added swappable `MAIL_TRANSPORT_TOKEN` (`SmtpMailTransport` via Nodemailer + Mailpit in `docker-compose.yml` for local dev, `MockMailTransport` in-memory outbox for unit/E2E tests) and bilingual Arabic RTL / English LTR HTML+text templates with HTML-escaping.
- [x] **Strict Verification Enforcement (`AuthModule`)**:
  - `POST /api/v1/auth/register` creates unverified accounts (or safely recovers unverified re-registrations outside cooldown), provisions the trial subscription, dispatches the verification link, and returns `201` without issuing session cookies.
  - `POST /api/v1/auth/login` verifies Argon2id credentials first and blocks unverified accounts with `403 EMAIL_NOT_VERIFIED`; `POST /api/v1/auth/refresh` blocks unverified sessions.
  - `POST /api/v1/auth/verify-email` atomically claims the single-use token, sets `emailVerifiedAt`, resets the 14-day Pro trial start window to verification time, and issues `HttpOnly` session cookies.
  - `POST /api/v1/auth/resend-verification` enforces `@Throttle` + per-account cooldown with anti-enumeration responses.
- [x] **Frontend Verification UX (`apps/web`)**: Added `/verify-email` (`VerifyEmailView`), updated `/register` redirect, added inline unverified login recovery banner + 1-click resend on `/login`, displayed verified email badge in `/settings`, and localized all messages in Arabic (`ar.json`) and English (`en.json`).
- [x] **Tests**: Added unit tests (`verification-email.template.spec.ts`, expanded `auth.service.spec.ts`) and updated all 6 PostgreSQL E2E suites (`18/18` unit suites / `100/100` tests, `6/6` E2E suites passing).

---

## Phase 7 — Launch Readiness

- [x] **7.1 Password Recovery & Session-Preserving Change (`feature/password-recovery`)**: Added `PasswordResetToken` migration, `POST /auth/forgot-password` (HTTP 202 anti-enumeration + cooldown), `POST /auth/reset-password` (atomic single-use claim, Argon2id rehash, full session revocation, audit log, bilingual reset & password-changed emails), `PATCH /users/me/password` (keeps current session while revoking other devices), `/forgot-password`, `/reset-password`, login link, and dedicated Security tab in `/settings`.
- [x] **7.2 Lifecycle & Billing Emails (`feature/lifecycle-emails`)**: Added `EmailDispatch` dedupe ledger migration, bilingual templates (`TRIAL_ENDING_3D/1D`, `TRIAL_ENDED`, `RENEWAL_7D/3D/1D`, `GRACE_STARTED`, `DOWNGRADED_TO_FREE`, `PAYMENT_RECEIPT`), and BullMQ-backed `EmailDispatchService` wired into `BillingService.runDailyLifecycle()` and Paymob `PAID` webhook settlement.
- [x] **7.3 Account Data Export & 14-Day Deletion (`feature/account-data-rights`)**: Added `GET /account/export` streaming ZIP of Excel-safe UTF-8 BOM CSVs + 24h signed attachment links on all plans including Free; `POST /account/deletion` (password + typed confirmation, 14-day grace window, `423 ACCOUNT_PENDING_DELETION` write-lock guard, cancel endpoint, daily S3 + cascade hard-delete job preserving anonymized `BillingInvoice` records for tax compliance); Data & Privacy tab in `/settings`, red `PendingDeletionBanner`, and updated `/privacy` legal copy.
- [x] **7.4 Onboarding Checklist (`feature/onboarding-checklist`)**: Added `User.onboardingDismissedAt`, computed `GET /users/me/onboarding` & `POST /users/me/onboarding/dismiss`, and dashboard `OnboardingChecklistCard` with SVG progress ring and trial countdown.
- [x] **7.5 Observability & Ops (`feature/observability`)**: Added opt-in PII-scrubbed `@sentry/nestjs` & `@sentry/nextjs` instrumentation (`SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` with `X-Request-Id` tags), `/health/live` & `/health/ready` (DB, Redis, S3) probes, and strict production startup env fail-fast validation.
- [x] **7.6 Production Deployment Config & CI (`feature/deployment-config`)**: Added `COOKIE_DOMAIN` same-site cookie support, Upstash `REDIS_URL` & tuned BullMQ polling (`drainDelay: 30`, `stalledInterval: 300s`), `render.yaml` blueprint, `docs/DEPLOYMENT.md` runbook, updated `.env.example`, and Prisma schema drift check in `.github/workflows/ci.yml`.
- [x] **Phase 7 Verification (`feature/phase7-e2e-and-docs`)**: Added PostgreSQL E2E suite `phase7-launch-readiness.e2e-spec.ts` covering all Phase 7 flows and verified full monorepo typecheck, lint, unit tests, E2E suites, and production builds.

---

## Phase 8 — Modernization, Sandbox Pilot, Illustrated Homepage & Public Pages

- [x] **8.1 Next.js 16, Cache Components & Partial Prerendering (`feature/nextjs-16-cache-components-ppr`)**: Upgraded `apps/web` to Next.js 16.5 & React 19, enabled `cacheComponents: true` and `partialPrefetching: true`, and isolated dynamic auth/cookie reads inside `<React.Suspense>` shells alongside `'use cache'` static sections.
- [x] **8.2 MVP Sandbox Billing Pilot & Serverless Deployment (`feat/mvp-sandbox-billing-pilot`)**: Added pending checkout lifecycle & countdown banner, sandbox mode detection & test-card helper, pilot grant/reset CLI scripts (`billing:grant-pilot`, `billing:reset-trial`), Vercel Web Analytics, and a zero-card Vercel Serverless API adapter with daily internal cron (`/api/v1/internal/cron/daily`).
- [x] **8.3 Responsive UX & Unit Duplication Polish (`feature/duplicate-units-floor-selection`, `bugfix/attachment-preview`)**: Completed full mobile and tablet responsiveness pass across marketing, auth, dashboard, entity, settings, billing, reports, and receipt pages; added per-unit floor selection in `DuplicateUnitDialog`; fixed authenticated attachment previews.
- [x] **8.4 Tailwind CSS v4 & Radix UI → Base UI Migration (`feature/tailwind-v4-shadcn-base-ui`)**: Upgraded Tailwind CSS to `v4.3.5` (`@tailwindcss/postcss`, `@theme inline`, `tw-animate-css`), updated `shadcn/ui` to `base-nova`, wrapped `AppProviders` with Base UI `DirectionProvider`, migrated all 12 UI primitives and consumer call sites (`render` + `nativeButton={false}`, localized `Select` `items` maps) to `@base-ui/react`, and removed all `@radix-ui/*` packages.
- [x] **8.5 Illustrated Homepage Redesign, Static Pages & Full-Stack Contact Us (`feature/homepage-redesign-and-public-pages`)**:
  - Added `ContactInquiry` Prisma model + migration (`20261220211500_add_contact_inquiries`), shared enums/DTOs, `replyTo` mail transport support, bilingual owner & auto-reply email templates, and throttled public `POST /api/v1/contact` with honeypot spam guard and unit tests (`33/33` suites, `155/155` tests passing).
  - Simplified and redesigned `/` into a 6-section bilingual homepage centered on bespoke Eirady SVG illustrations (`HeroEcosystemIllustration`, 3-step workflow SVGs, interactive reactive `FifoPipeDiagramSvg`, `DepositVaultDiagramSvg`, `AuditReversalDiagramSvg`, and 4 capability spot SVGs).
  - Unified `/pricing`, `/guide`, `/terms`, `/privacy`, and `/refund-policy` under a shared public shell (`PublicPageHeader`, Base UI `Accordion`, Nile Spruce CTA footer); added bilingual `/about`, searchable `/faq` (with `FAQPage` JSON-LD and URL query sync), `/contact`, and static `/sitemap.xml` & `/robots.txt`.
