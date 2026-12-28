# Eirady (`إيرادي`) — Product Enhancements & Feature Backlog

> **Purpose:** Living product backlog capturing prioritized feature ideas, Egyptian-market enhancements, tier-unlocking capabilities, UX polish, and engineering improvements to revisit across upcoming releases.
>
> **Related Plans:**
> - [owner_ops_features_plan.md](./owner_ops_features_plan.md) — Detailed technical spec for **Annual Rent Escalation**, **Move-in/Move-out Unit Inspections**, and **Maintenance Tickets**.
> - [saas_subscription_plan.md](./saas_subscription_plan.md) — Subscription tiers (`Free`, `Starter`, `Pro`, `Business`) and Paymob billing design.
> - [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) — Core milestone tracker (Phases 0–8).

---

## Priority Top 5 Focus List

These five items deliver the highest immediate value for Egyptian landlords and form the recommended near-term roadmap:

| Priority | Feature | Status | Effort | Target Plans |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Annual Rent Escalation (`الزيادة السنوية`)** — Phase 1 of [owner_ops_features_plan.md](./owner_ops_features_plan.md) | Implemented (Phase 1) | Low–Med | All Plans |
| **2** | **1-Tap WhatsApp Rent Reminders + InstaPay / Vodafone Cash Details** *(with Phase 2 optional Meta WhatsApp Cloud API automation)* | Backlog | Low (1-Tap) / Med–High (API) | 1-Tap: All • Auto API: Pro / Business |
| **3** | **One-Click Lease Renewal (`تجديد العقد`) & Expiring Lease Alerts (60 / 30 / 15 days)** | Backlog | Low–Med | All Plans |
| **4** | **Move-in/Move-out Unit Inspections (`توثيق حالة الوحدة`)** — Phase 2 of [owner_ops_features_plan.md](./owner_ops_features_plan.md) | Implemented (Phase 2) | Medium | Starter+ |
| **4b** | **Maintenance Tickets (`متابعة الصيانة`)** — Phase 3 of [owner_ops_features_plan.md](./owner_ops_features_plan.md) | Implemented (Phase 3) | Medium | Starter+ |
| **5** | **Tenant Payment Proof Link (InstaPay Upload → 1-Click Landlord Approval)** | Backlog | Medium | Starter+ / Pro |

---

## Deep Dive (Feature #2): 1-Tap WhatsApp Reminders vs. Meta WhatsApp Cloud API Automation

Because WhatsApp is the #1 communication channel between Egyptian landlords and tenants, there are **two distinct approaches** — and they work best as **Stage 1 (ship fast, zero cost)** followed by **Stage 2 (paid automation for larger portfolios)**.

### Option A: 1-Tap WhatsApp Rent Reminder (`wa.me` Deep Link)
- **How it works:** Same zero-infrastructure pattern already used on Eirady's payment receipts (`https://wa.me/20XXXXXXXXXX?text=...`). On any **Due Today (`ميعاده النهارده`)** or **Late (`متأخر`)** rent row, clicking **"Send Reminder"** opens the landlord's own WhatsApp app/Web with a polite, pre-filled Arabic or English message containing:
  - Tenant name & unit/property
  - Month & exact remaining EGP amount
  - Landlord's saved payout details (**InstaPay handle**, **Vodafone Cash number**, or **Bank IBAN**)
- **Pros:**
  - **Zero recurring cost** (no Meta per-message fees, no SaaS margin erosion on Free/Starter plans).
  - **No Meta Business verification or template approval** required — can be built and shipped in ~1 day.
  - **Sent from the landlord's own personal WhatsApp number**, so the tenant immediately recognizes who is messaging them and can reply directly with an InstaPay screenshot.
  - **Editable before sending**: the landlord can soften or personalize the message for a specific tenant before tapping Send.
- **Cons:**
  - **Manual per tenant** — fine for 3–15 units, tedious for 40–200 units.
  - Cannot run automatically in the background via cron while the landlord is busy or traveling.
  - No automatic delivery/read receipt tracking inside Eirady (can only log "Reminder clicked at timestamp").

### Option B: Automated Meta WhatsApp Business Cloud API Integration
- **How it works:** Eirady's backend (via existing BullMQ / daily `Africa/Cairo` cron) calls the official **Meta WhatsApp Cloud API** using Meta-approved **Utility Message Templates** to send reminders automatically (e.g., 3 days before due date, on due date, and 3 days after overdue) and optionally send payment receipts automatically the moment a payment is recorded.
- **Pros:**
  - **Hands-free automation** — huge value for Pro/Business landlords managing 20–200 units.
  - **Consistent, impersonal reminders** — many Egyptian landlords actually *prefer* an official system message ("إشعار تلقائي من إيرادي...") because it removes the personal awkwardness of chasing a tenant for rent!
  - **Delivery & read telemetry** via Meta webhooks (`sent` → `delivered` → `read` → `failed`) logged directly on each rent schedule.
  - Can include an interactive CTA button (e.g., **"View Rent & Upload Receipt"** linking straight to Feature #5's Tenant Payment Proof Link).
- **Cons & Operational Requirements:**
  - **Per-message cost:** Meta charges per **Utility template message** in Egypt (typically low per message, ~$0.004–$0.01 depending on Meta's current Egypt rate card, though rates can change), so you must budget/cap monthly quotas per plan or sell message bundles.
  - **Meta Business Verification & Compliance:** Requires a verified Meta Business Manager account, a dedicated Eirady WhatsApp phone number (cannot be used simultaneously on a regular WhatsApp app), official privacy policy, and pre-approved Arabic/English **Utility templates** (Meta rejects templates that look promotional).
  - **Sender identity:** Messages arrive from **Eirady's official verified WhatsApp number** (e.g., *"إيرادي — نيابةً عن م. أحمد منصور"*), not the landlord's personal phone — unless you build complex Embedded Signup per landlord (usually unnecessary early on).
  - **Opt-out & anti-spam handling:** Must respect tenant opt-outs and avoid high block rates that lower Meta's phone quality rating.

### Side-by-Side Comparison

| Dimension | 1-Tap WhatsApp (`wa.me`) | Meta WhatsApp Cloud API |
| :--- | :--- | :--- |
| **Build Time** | ~1 day | ~1–2 weeks (incl. Meta verification & webhooks) |
| **Ongoing Cost** | **0 EGP** | Meta per-template fee (Egypt Utility rate) |
| **Sender Number** | Landlord's own WhatsApp | Eirady's verified Business WhatsApp |
| **Automation** | Manual tap per reminder | Fully automatic via daily cron |
| **Delivery / Read Status** | Click-only log | Full webhook tracking (`sent` / `delivered` / `read`) |
| **Best Plan Tier** | **All plans** (Free, Starter, Pro, Business) | **Pro** (monthly quota) & **Business** (higher quota / add-on) |

### Recommended Rollout Strategy
1. **Ship Stage 1 first (1-Tap + Payout Details in Settings):** Immediate value for 100% of users at zero cost, plus a subtle reminder log (`Last reminded: 2 days ago`).
2. **Add Stage 2 (Meta Cloud API) as a Pro/Business upsell:** Once active paying landlords grow, enable automated Utility templates from Eirady's verified number with monthly quotas (e.g., 50/mo on Pro, 300/mo on Business) and deep links to Feature #5's Tenant Payment Proof page.

---

## Full Categorized Backlog

### 1. Egyptian-Market Landlord Features

- [x] **Annual Rent Escalation (`الزيادة السنوية`)** — Implemented in Phase 1 of [owner_ops_features_plan.md](./owner_ops_features_plan.md). Supports `%` or fixed EGP periodic increases, Egyptian rounding modes (`NEAREST_1` default, `NEAREST_5`, `NEAREST_10`, `NONE`), amendment rebasing, live preview table, and 30-day advance `RENT_ESCALATION_UPCOMING` notifications.
- [ ] **1-Tap WhatsApp Rent Reminders + Saved Payout Details** — Save landlord InstaPay handle, Vodafone Cash number, and bank IBAN in Settings; generate polite bilingual reminder messages on Due Today / Late rows with optional reminder timestamp tracking.
- [ ] **Automated WhatsApp Reminders (Meta Cloud API)** — Scheduled Utility template reminders (before due, due day, overdue) and automatic payment receipt dispatch for Pro/Business tiers with delivery/read webhooks.
- [ ] **One-Click Lease Renewal (`تجديد العقد`) & Expiring Lease Alerts** — Automated 60 / 30 / 15-day expiry notifications; 1-click renew wizard that clones tenant/unit details, carries forward security deposit cleanly, and applies any updated rent or escalation rule.
- [x] **Move-in / Move-out Unit Inspections (`توثيق حالة الوحدة`)** — Implemented in Phase 2 of [owner_ops_features_plan.md](./owner_ops_features_plan.md). Mobile-friendly checklist + custom items, client-side compressed multi-photo uploads, electricity/water/gas meter readings, immutable finalized lock, printable handover view, before/after comparison, and 1-click link to deposit deductions (`Starter+`).
- [x] **Maintenance Tickets (`متابعة الصيانة`)** — Implemented in Phase 3 of [owner_ops_features_plan.md](./owner_ops_features_plan.md). Issue tracking with photos, priority, vendor, cost bearer (`OWNER` / `TENANT` / `SHARED`), 1-click launch from damaged Move-Out comparison items, unlimited mid-lease `PERIODIC` inspections, and atomic settlement into an `Expense` and/or lease deposit `DEDUCTION` (`Starter+`).
- [ ] **Recurring Expenses & Shared Building Costs (`مصروفات العمارة الشهرية`)** — Auto-generate repeating monthly expenses (guard/`بواب`, elevator maintenance, staircase electricity, garbage collection) and optionally split shared building service fees (`اتحاد الملاك`) across units.
- [ ] **Post-Dated Cheques Tracker (`متابعة الشيكات المؤجلة`)** — Track cheque number, bank, maturity date, cheque photo, and lifecycle (`Held` → `Deposited` → `Cleared` / `Bounced`) with 5-day maturity reminders and 1-click conversion into a rent `Payment`.

---

### 2. Tier-Unlocking & Revenue Expansion Features (Pro / Business)

- [ ] **Tenant Self-Service Portal (Passwordless Magic Link)** — Secure token-gated link per active lease (shared via WhatsApp) allowing tenants to view rent dates, download past receipts, check security deposit balance, and upload an **InstaPay / bank transfer screenshot** into a landlord **"Pending Approval"** queue for 1-click payment recording.
- [ ] **Team Access & Role-Based Permissions (`صلاحيات المساعدين والمحاسب`)** — Invite team members under a landlord workspace with granular roles:
  - `Owner` (full control & billing)
  - `Collector / Manager` (record payments, expenses, maintenance; cannot void/delete or view total net profit)
  - `Accountant` (read-only financial reports & Excel exports)
- [ ] **Management Office / Co-Owner Mode (`مكاتب إدارة الأملاك والشركاء`)** — Track property co-ownership shares or third-party owner accounts with configurable management commission (`5–10%`) and printable **Monthly Owner Payout Statement PDFs** (`Rent Collected − Expenses − Commission = Net Payout`).

---

### 3. UX, Mobile & Analytics Polish

- [ ] **Installable Mobile PWA + Quick-Action FAB** — Enhance PWA installability ("Add to Home Screen" on iOS/Android) with a mobile floating `+` button for 10-second `Record Payment` / `Record Expense` entry on the go.
- [ ] **Global Command Palette / Quick Search (`Ctrl + K`)** — Instant search across tenants (name/phone), units, properties, leases, and quick actions from any dashboard page.
- [ ] **Richer Portfolio Analytics**
  - **Property-by-Property Profitability & Yield**: rank properties by Net Profit and highlight high-maintenance units.
  - **3-Month Expected Cash Flow Forecast**: project expected income from active upcoming schedules.
  - **Tenant Payment Reliability Score**: show average days late and on-time payment streaks on tenant detail pages.
- [ ] **1-Click Public Interactive Demo** — Add a "Try Live Demo" CTA on the marketing homepage launching a seeded sandbox experience so prospective landlords can explore Eirady before signing up.
- [ ] **Printable Egyptian Lease Summary / Handover Sheet** — Clean A4 bilingual printable summary of lease terms, payment schedule, and handover checklist ready for signing.

---

### 4. Engineering, QA & Housekeeping Improvements

- [ ] **Regenerate Downloadable User Guide PDFs** — Rebuild `apps/web/public/docs/eirady-user-guide-ar.pdf` and `apps/web/public/docs/eirady-user-guide-en.pdf` from `/guide` so they match the new simplified Egyptian-friendly vocabulary and **Outfit** English typography.
- [ ] **Sync `README.md` Typography Reference** — Update `Plus Jakarta Sans` → `Outfit` in `README.md`.
- [ ] **Expand Frontend Playwright E2E Smoke Suite** — Playwright Chromium E2E is now set up in `apps/web` (`pnpm test:e2e:web`) covering the full Move-in / Move-out Unit Inspections workflow; expand it to cover Login → Record Payment → Receipt → Dashboard KPIs in both `ar` (RTL) and `en` (LTR) alongside the backend unit (40 suites) and API E2E (8 suites) coverage.
- [ ] **Production Observability (Sentry + Structured Logging)** — Capture frontend/API exceptions and Paymob webhook anomalies with automated alerting.
