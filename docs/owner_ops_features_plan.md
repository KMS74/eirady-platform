# Owner Operations Features: Annual Rent Escalation, Move-in/Move-out Inspections, Maintenance Tickets

This covers the three gaps from the broker's Facebook feedback:

1. **الزيادة السنوية:** automatic annual (or periodic) rent increases built into the lease.
2. **توثيق حالة الوحدة قبل وبعد المستأجر:** move-in and move-out inspections with a checklist, photos, and meter readings, plus a side-by-side comparison that links to deposit deductions.
3. **متابعة الصيانة:** simple maintenance tickets with photos, a status flow, and who pays. A resolved ticket can become an `Expense` or a deposit `DEDUCTION`.

Delivery is in **3 independent phases**, ordered from highest value and lowest effort. Each phase ships on its own with its own migration.

```mermaid
flowchart LR
  P1["Phase 1: Rent Escalation (schema + engine)"] --> P2["Phase 2: Unit Inspections (new module + photos)"]
  P2 --> P3["Phase 3: Maintenance Tickets (new module + Expense/Deposit links)"]
```

---

## User Review Required

> [!IMPORTANT]
> **How escalation works with the current design.** Rent schedules are already **pre-generated for the whole lease when it is activated** (`RentSchedulesService.generateForLease` → `buildMonthlyScheduleSpecs`). So escalation is computed **inside the pure schedule engine**. The increased amounts get written into future `RentSchedule` rows at activation. **No cron job is needed to apply increases.** A notification 30 days before each increase is added only as a reminder.

> [!IMPORTANT]
> **Finalized inspections are immutable.** This follows the existing ethos of posted payments and expenses being reversible but not editable. An inspection starts as `DRAFT`, which you can edit and add or remove photos on. Once `FINALIZED`, it is locked and its photos cannot be deleted. This is what makes it useful as evidence in a deposit dispute.

> [!WARNING]
> **Manual amendments vs. escalation.** With both, a manual `RentAmendment` overrides the rent from its effective date, and later escalation steps **compound from the amended rent**. Example: base 10,000, 10%/yr. Year 2 is 11,000. A manual amendment in year 2 sets 12,000. Year 3 becomes 13,200. This keeps `amendRent` working as it does today.

---

## Delivery Status & Resolved Decisions

- **Phase 1 (Annual Rent Escalation):** ✅ **Implemented** on branch `feature/annual-rent-escalation` (migration `20261225122000_add_lease_rent_escalation`).
  - **Plan Gating:** Included on all plans (`FREE`, `STARTER`, `PRO`, `BUSINESS`).
  - **Rounding:** Per-lease `RentRoundingMode` defaulting to `NEAREST_1` (`NEAREST_1`, `NEAREST_5`, `NEAREST_10`, `NONE`).
  - **Shared Engine:** Exact `BigInt` integer-piaster math in `packages/shared/src/rent-escalation.ts` shared by API schedule generation, notifications, and Web live previews.
- **Phase 2 (Move-in/Move-out Unit Inspections):** ✅ **Implemented** on branch `feature/unit-inspections` (migration `20261226171549_add_unit_inspections`).
  - **Plan Gating:** `unitInspections` enabled on `STARTER`, `PRO`, and `BUSINESS` for mutations; read-only access preserved on `FREE` (ADR-013).
  - **Key Decisions:** `MOVE_OUT` allowed on `ACTIVE`, `EXPIRED`, and `TERMINATED` leases; `MOVE_OUT` clones `MOVE_IN` custom items for 1-to-1 comparison; client-side photo compression (`<= 1600px`); immutable `FINALIZED` evidence lock; printable `@media print` handover sheet; linked `DepositTransaction.sourceInspectionId`.
- **Phase 3 (Maintenance Tickets + Milestone 2F Periodic Inspections & Maintenance Bridge):** ✅ **Implemented** on branch `feature/maintenance-and-periodic-inspections` (migration `20261227001500_add_maintenance_and_periodic_inspections`).
  - **Plan Gating:** `maintenance` enabled on `STARTER`, `PRO`, and `BUSINESS` for mutations; read-only access preserved on `FREE` (ADR-013).
  - **Key Decisions:** Unlimited `PERIODIC` inspections on `ACTIVE` leases via PostgreSQL partial unique index (`WHERE type IN ('MOVE_IN', 'MOVE_OUT')`); 1-click damaged-row comparison bridge (`sourceInspectionItemId`); terminal `RESOLVED`/`CANCELED` states with 1-click Follow-Up; atomic `POST /maintenance/:id/resolve` settlement creating linked `Expense` and/or `DepositTransaction` (`DEDUCTION`) in one transaction; resolved-ticket photo deletion lock; optional vacant-unit `MAINTENANCE` status toggle.

---

## Open Questions (Resolved for Phase 1)

> [!IMPORTANT]
> **1. Plan gating.** I recommend:
> | Feature | FREE | STARTER | PRO | BUSINESS |
> |---|---|---|---|---|
> | Rent escalation | ✅ | ✅ | ✅ | ✅ |
> | Unit inspections (move-in/out) | ❌ (view teaser) | ✅ | ✅ | ✅ |
> | Maintenance tickets | ❌ | ✅ | ✅ | ✅ |
>
> Escalation is core lease data, so blocking it would feel broken. Photos already consume the existing `storageMb` cap. This changes `maintenance` from PRO-only (current `plans.ts`) to STARTER+. Do you agree, or keep maintenance PRO-only?

> [!IMPORTANT]
> **2. Escalation rounding.** Egyptian contracts usually land on round numbers. Should the computed rent be rounded to **nearest 1 EGP** (my default), **nearest 5 / 10 EGP**, or kept at 2 decimals? I'd make it a per-lease option defaulting to "nearest 1 EGP".

> [!IMPORTANT]
> **3. Scope per run.** Implement **Phase 1 only first** and verify before moving on (recommended), or all 3 phases in one go?

> [!NOTE]
> **4. Out of scope unless you want it now:** handover PDF export (I'd add it later in the same style as receipts), tenant-side signatures, charging tenants for repairs via an extra rent-schedule line (for now tenant-borne costs go through the deposit), and recurring/preventive maintenance.

---

## Proposed Changes

### Phase 1: Annual Rent Escalation

#### [MODIFY] [schema.prisma](file:///d:/Learning/React/Property%20Management%20SaaS/apps/api/prisma/schema.prisma)
```prisma
enum RentEscalationType {
  NONE
  PERCENT
  FIXED_AMOUNT
}

enum RentRoundingMode {
  NONE      // 2 decimals
  NEAREST_1
  NEAREST_5
  NEAREST_10
}

model Lease {
  // ...existing fields
  escalationType           RentEscalationType @default(NONE) @map("escalation_type")
  escalationValue          Decimal?           @map("escalation_value") @db.Decimal(14, 2) // % (e.g. 10.00) or EGP amount
  escalationIntervalMonths Int                @default(12) @map("escalation_interval_months")
  escalationRounding       RentRoundingMode   @default(NEAREST_1) @map("escalation_rounding")
}
```
New migration: `apps/api/prisma/migrations/<ts>_add_lease_rent_escalation/`. The defaults are backward-compatible, so existing leases get `NONE`.

#### [MODIFY] [rent-schedule-engine.ts](file:///d:/Learning/React/Property%20Management%20SaaS/apps/api/src/modules/rent-schedules/domain/rent-schedule-engine.ts)
Add an optional `escalation` input. For each period index `k`, `step = floor(k / intervalMonths)`. Rent is resolved by walking steps from the latest base, which is either the lease base or the last amendment ≤ period:
```ts
export interface RentEscalationRule {
  type: 'NONE' | 'PERCENT' | 'FIXED_AMOUNT';
  value: Decimal | string | null;
  intervalMonths: number;          // 1..60
  rounding: 'NONE' | 'NEAREST_1' | 'NEAREST_5' | 'NEAREST_10';
}

// inside buildMonthlyScheduleSpecs loop, replacing the current amendment-only resolution:
const { base, baseStep } = resolveBaseForPeriod(k, periodStartIso, input); // last amendment wins, its step = step at its effective period
const stepsSinceBase = Math.floor(k / interval) - baseStep;
const amountDue = applyEscalation(base, stepsSinceBase, rule); // compound % or + fixed*steps, then round
```
Plus a new exported pure helper, `computeEscalationTimeline(lease)`, which returns `[{ effectiveFromIso, rent }]` for the UI preview and for notifications.

#### [NEW] `rent-schedule-escalation.spec.ts`
Jest cases: 10% yearly over 3 years with compounding, fixed +500 every 12 months, 6-month interval, rounding modes, an amendment mid-term rebasing the escalation, a lease shorter than the interval (no change), and month-end anchoring (start Jan 31) still producing correct step boundaries.

#### [MODIFY] [rent-schedules.service.ts](file:///d:/Learning/React/Property%20Management%20SaaS/apps/api/src/modules/rent-schedules/rent-schedules.service.ts) and [leases.service.ts](file:///d:/Learning/React/Property%20Management%20SaaS/apps/api/src/modules/leases/leases.service.ts)
- `generateForLease` and the `update` re-spec path (lines ~801–825) pass the lease's escalation rule into `buildMonthlyScheduleSpecs`.
- `create` and `update` persist the escalation fields. In `update`, changing escalation follows the same rules as changing rent/dates today: allowed on `DRAFT`, and on `ACTIVE` only if no affected future schedule has allocated payments. The existing `lease-mutation-policy.ts` gets a new `escalation` mutation kind.
- `amendRent`: today `affectedSchedules` are all set to one flat `newRent`. Change it to recompute amounts via the engine for the affected window, so post-amendment escalation steps stay correct.
- `findOne` DTO: add `escalation` and `escalationTimeline` (`currentRent`, `nextIncreaseDate`, `nextRent`).

#### [MODIFY] [create-lease.dto.ts](file:///d:/Learning/React/Property%20Management%20SaaS/apps/api/src/modules/leases/dto/create-lease.dto.ts), `lease-actions.dto.ts`
Optional `escalationType`, `escalationValue` (PERCENT: 0.01–100; FIXED: >0), `escalationIntervalMonths` (1–60, default 12), `escalationRounding`. Cross-field validation: value is required when type ≠ NONE.

#### [MODIFY] `packages/shared/src/enums.ts`, `types.ts`
Add `RentEscalationType`, `RentRoundingMode`, the `LeaseDetailDto.escalation*` fields, and a new `NotificationType.RENT_ESCALATION_UPCOMING`.

#### [MODIFY] [notification-generator.ts](file:///d:/Learning/React/Property%20Management%20SaaS/apps/api/src/modules/notifications/domain/notification-generator.ts) and `notifications.service.ts`
New pure builder `buildEscalationNotificationDrafts(leases, todayIso, leadDays = 30)`, with bilingual text, for example:
> «زيادة إيجار قادمة — شقة 3: الإيجار هيزيد من 10,000 إلى 11,000 ج.م بداية من 2027-01-01.»

It uses the existing dedupe-by-entity mechanism (`entityType: 'LEASE'`, `entityId`, per-step key).

#### Web (Phase 1)
- **Create/Edit lease dialogs** (`features/leases/*`): add a collapsible section, «الزيادة السنوية», with a type segmented control (none / percent / fixed), a value, an interval (default "كل 12 شهر"), and rounding. It also shows a **live preview table** (Year 1: 10,000 • Year 2: 11,000 • Year 3: 12,100), computed client-side with the same logic. The logic is moved into `@eirady/shared` so the API and web share one implementation.
- **Lease detail page** ([page.tsx](file:///d:/Learning/React/Property%20Management%20SaaS/apps/web/src/app/(dashboard)/leases/%5Bid%5D/page.tsx)): a summary chip «زيادة 10% سنويًا — الزيادة الجاية 2027-01-01 ← 11,000 ج.م», and the "Amendments" tab also lists the auto-escalation timeline.
- `messages/ar.json` and `en.json`: new `leases.escalation.*` keys.

> [!NOTE]
> To avoid duplicating the math, the core `applyEscalation` and `computeEscalationTimeline` helpers live in `packages/shared/src/rent-escalation.ts` (pure, Decimal-free, operating on integer piasters). The API engine wraps them with `decimal.js`, and parity tests confirm both give identical results.

---

### Phase 2: Move-in / Move-out Unit Inspections

#### [MODIFY] [schema.prisma](file:///d:/Learning/React/Property%20Management%20SaaS/apps/api/prisma/schema.prisma)
```prisma
enum InspectionType   { MOVE_IN MOVE_OUT }
enum InspectionStatus { DRAFT FINALIZED }
enum ItemCondition    { GOOD FAIR DAMAGED MISSING NOT_APPLICABLE }

model UnitInspection {
  id               String           @id @default(uuid()) @db.Uuid
  ownerId          String           @map("owner_id") @db.Uuid
  unitId           String           @map("unit_id") @db.Uuid
  leaseId          String           @map("lease_id") @db.Uuid
  type             InspectionType
  status           InspectionStatus @default(DRAFT)
  inspectedAt      DateTime         @map("inspected_at") @db.Date
  electricityMeter Decimal?         @map("electricity_meter") @db.Decimal(14, 2)
  waterMeter       Decimal?         @map("water_meter") @db.Decimal(14, 2)
  gasMeter         Decimal?         @map("gas_meter") @db.Decimal(14, 2)
  keysCount        Int?             @map("keys_count")
  generalNotes     String?          @map("general_notes") @db.Text
  finalizedAt      DateTime?        @map("finalized_at") @db.Timestamptz(3)
  createdAt        DateTime         @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt        DateTime         @updatedAt @map("updated_at") @db.Timestamptz(3)

  owner       User                 @relation(fields: [ownerId], references: [id], onDelete: Restrict)
  unit        Unit                 @relation(fields: [unitId, ownerId], references: [id, ownerId], onDelete: Restrict)
  lease       Lease                @relation(fields: [leaseId, ownerId], references: [id, ownerId], onDelete: Restrict)
  items       InspectionItem[]
  photos      Attachment[]         @relation("InspectionPhotos")
  deductions  DepositTransaction[] @relation("InspectionDeductions")

  @@unique([id, ownerId])
  @@unique([leaseId, type])          // one move-in + one move-out per lease
  @@index([ownerId, unitId, inspectedAt])
  @@map("unit_inspections")
}

model InspectionItem {
  id           String        @id @default(uuid()) @db.Uuid
  ownerId      String        @map("owner_id") @db.Uuid
  inspectionId String        @map("inspection_id") @db.Uuid
  areaKey      String        @map("area_key") @db.VarChar(60)   // e.g. WALLS_PAINT, BATHROOM_PLUMBING or "custom:<slug>"
  label        String        @db.VarChar(120)                    // display label (owner can rename/add custom)
  condition    ItemCondition @default(GOOD)
  notes        String?       @db.Text
  sortOrder    Int           @default(0) @map("sort_order")

  inspection UnitInspection @relation(fields: [inspectionId, ownerId], references: [id, ownerId], onDelete: Cascade)
  photos     Attachment[]   @relation("InspectionItemPhotos")

  @@index([inspectionId, sortOrder])
  @@map("inspection_items")
}
```
- `Attachment`: add nullable `inspectionId` and `inspectionItemId` FKs, plus the `AttachmentEntityType.INSPECTION` enum value. This keeps all files in the existing S3 + storage-quota pipeline.
- `DepositTransaction`: add nullable `sourceInspectionId`. A deduction made from the comparison screen keeps a link to its evidence.

**Default checklist template** (seeded per inspection, all editable, and custom rows can be added):
الدهانات والحوائط • الأرضيات • الأبواب والشبابيك • الحمامات والسباكة • المطبخ • الكهرباء والإضاءة • التكييفات • الأجهزة والفرش • المفاتيح والأقفال

#### [NEW] `apps/api/src/modules/inspections/`
| File | Purpose |
|---|---|
| `inspections.module.ts` / `.controller.ts` / `.service.ts` | CRUD + finalize |
| `dto/*.dto.ts` | create / update / upsert-items / attach-photo |
| `domain/inspection-comparison.ts` (+ `.spec.ts`) | Pure: pairs MOVE_IN vs MOVE_OUT items by `areaKey` and flags *worsened* conditions, plus meter consumption deltas |
| `domain/inspection-mutation-policy.ts` (+ `.spec.ts`) | Pure guards: DRAFT-only edits, MOVE_OUT requires lease ACTIVE/EXPIRED/TERMINATED, FINALIZED lock |

Endpoints (all owner-scoped, gated by `assertFeature(ownerId, 'unitInspections')`):
```
POST   /leases/:leaseId/inspections                 { type, inspectedAt, ...meters }   → seeds default items
GET    /leases/:leaseId/inspections                 → both inspections + comparison summary
GET    /inspections/:id
PATCH  /inspections/:id                             (DRAFT only)
PUT    /inspections/:id/items                       bulk upsert items (DRAFT only)
POST   /inspections/:id/photos                      { attachmentId, itemId? }  (DRAFT only)
DELETE /inspections/:id/photos/:attachmentId        (DRAFT only)
POST   /inspections/:id/finalize                    → locks, audit log
GET    /leases/:leaseId/inspections/comparison
```
- `AttachmentsService.remove`: also refuses deletion when the attachment is linked to a FINALIZED inspection.
- `LeasesService.recordDepositTransaction`: accepts optional `sourceInspectionId` (must be the same lease's FINALIZED MOVE_OUT).
- Audit log `entityType: 'INSPECTION'` for create, update, and finalize.

#### Web (Phase 2)
- **Lease detail page**: new tab «الاستلام والتسليم» with two cards (Move-in / Move-out) showing status, date, meters, and photo count, and a "Start / Continue / View" action.
- **New route** `app/(dashboard)/leases/[id]/inspections/[inspectionId]/page.tsx`: a mobile-first checklist. Each row has a condition chip group, notes, and a "📷 Add photos" button that uses the native camera on phones (`<input accept="image/*" capture="environment" multiple>`). Photos are **compressed client-side** to ≤ 1600 px / ~0.8 MB (canvas → webp/jpeg) before calling the existing attachment upload. Meter readings sit at the top. "Finalize" opens a confirm dialog explaining the lock.
- **Comparison view** `.../inspections/compare`: rows side by side (قبل / بعد) with thumbnails, worsened items highlighted, meter deltas, and a **"خصم من التأمين"** button. It opens the existing `RecordDepositDialog` prefilled with type `DEDUCTION`, a reason built from the flagged items, and `sourceInspectionId`.
- Terminate/expire flow: after termination, a CTA reads «سجّل حالة الوحدة عند التسليم».
- `features/inspections/` hooks and dialogs. `ar.json` and `en.json` get `inspections.*` keys.

---

### Phase 3: Maintenance Tickets

#### [MODIFY] [schema.prisma](file:///d:/Learning/React/Property%20Management%20SaaS/apps/api/prisma/schema.prisma)
```prisma
enum MaintenanceStatus   { OPEN IN_PROGRESS RESOLVED CANCELED }
enum MaintenancePriority { LOW MEDIUM HIGH URGENT }
enum MaintenanceCategory { PLUMBING ELECTRICAL AC CARPENTRY PAINTING APPLIANCES CLEANING OTHER }
enum CostBearer          { OWNER TENANT SHARED UNDECIDED }

model MaintenanceRequest {
  id            String              @id @default(uuid()) @db.Uuid
  ownerId       String              @map("owner_id") @db.Uuid
  propertyId    String              @map("property_id") @db.Uuid
  unitId        String?             @map("unit_id") @db.Uuid
  leaseId       String?             @map("lease_id") @db.Uuid      // auto-filled with active lease of unit
  title         String              @db.VarChar(160)
  description   String?             @db.Text
  category      MaintenanceCategory @default(OTHER)
  priority      MaintenancePriority @default(MEDIUM)
  status        MaintenanceStatus   @default(OPEN)
  costBearer    CostBearer          @default(UNDECIDED) @map("cost_bearer")
  estimatedCost Decimal?            @map("estimated_cost") @db.Decimal(14, 2)
  actualCost    Decimal?            @map("actual_cost") @db.Decimal(14, 2)
  vendor        String?             @db.VarChar(160)
  reportedAt    DateTime            @map("reported_at") @db.Date
  resolvedAt    DateTime?           @map("resolved_at") @db.Date
  resolutionNotes String?           @map("resolution_notes") @db.Text
  expenseId              String?    @unique @map("expense_id") @db.Uuid
  depositTransactionId   String?    @unique @map("deposit_transaction_id") @db.Uuid
  createdAt     DateTime            @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt     DateTime            @updatedAt @map("updated_at") @db.Timestamptz(3)
  // relations: owner, property, unit?, lease?, expense?, depositTransaction?, photos Attachment[] @relation("MaintenancePhotos")

  @@unique([id, ownerId])
  @@index([ownerId, status, priority])
  @@index([propertyId, status])
  @@index([unitId, status])
  @@map("maintenance_requests")
}
```
- `Attachment`: nullable `maintenanceRequestId` and the `AttachmentEntityType.MAINTENANCE` value.
- `AuditAction`: add `RESOLVE` and `CANCEL` (or reuse `UPDATE` with a reason, to be decided during implementation; reuse is the default).

#### [NEW] `apps/api/src/modules/maintenance/`
- `domain/maintenance-transition-policy.ts` (+ spec), a pure state machine: `OPEN → IN_PROGRESS → RESOLVED`, `OPEN|IN_PROGRESS → CANCELED`, and `RESOLVED`/`CANCELED` are terminal (a reopen creates a new ticket).
- Endpoints (gated by `assertFeature(ownerId, 'maintenance')`):
```
POST   /maintenance                 create (unitId optional; leaseId auto-resolved from active lease)
GET    /maintenance                 filters: status, priority, propertyId, unitId; pagination
GET    /maintenance/:id
PATCH  /maintenance/:id             (non-terminal only)
POST   /maintenance/:id/status      { status, notes }
POST   /maintenance/:id/resolve     { actualCost, resolvedAt, costBearer, resolutionNotes,
                                      createExpense?: boolean, deductFromDeposit?: { amount } }
POST/DELETE /maintenance/:id/photos
```
- `resolve` runs in **one Prisma transaction**. It updates the ticket and, depending on the options, calls `ExpensesService` (category mapped from the ticket: PLUMBING/ELECTRICAL/… → `REPAIRS`, CLEANING → `CLEANING`, else `MAINTENANCE`) and/or the lease deposit `DEDUCTION`, storing both IDs. Both services get a `tx`-accepting internal method, following the pattern `generateForLease(…, tx)` already uses.
- Units: optionally auto-set `administrativeStatus = MAINTENANCE` when an URGENT ticket opens on a vacant unit. **Off by default** (only offered as a checkbox).

#### Web (Phase 3)
- New sidebar item and route `app/(dashboard)/maintenance/page.tsx`: a list with status tabs (مفتوحة / جاري التنفيذ / تم الحل), priority badges, and filters. A create dialog has property → unit selection, category, priority, photos, and estimated cost.
- Detail sheet or page: timeline of status changes (from the audit log), photos, and a **Resolve dialog** with cost, who pays (المالك / المستأجر / مشترك), and toggles «سجّلها كمصروف» / «اخصمها من التأمين».
- A "الصيانة" section on the unit and lease detail pages showing that entity's tickets.
- Dashboard widget: open/urgent ticket count.
- `features/maintenance/`, plus `ar.json` and `en.json` `maintenance.*` keys.

---

### Shared / Billing (applies across phases)

#### [MODIFY] [plans.ts](file:///d:/Learning/React/Property%20Management%20SaaS/packages/shared/src/plans.ts)
- Add the `'unitInspections'` feature key (`maintenance` already exists), and set per-plan flags per Open Question 1.
#### [MODIFY] [pricing-content.ts](file:///d:/Learning/React/Property%20Management%20SaaS/apps/web/src/lib/content/pricing-content.ts) and the marketing "why Eirady" section
- List «زيادة سنوية تلقائية», «توثيق الاستلام والتسليم بالصور», and «متابعة الصيانة» as features, removing "coming soon" labels where they apply.

---

## Verification Plan

### Automated Tests
```powershell
pnpm db:generate
pnpm --filter @eirady/api prisma:migrate   # creates & applies each phase's migration on local docker Postgres
pnpm typecheck                          # shared + api + web
pnpm lint
pnpm test                               # jest: new escalation, comparison, mutation-policy, transition-policy specs + existing suites
pnpm test:e2e                           # existing e2e suite must stay green
pnpm build
```
New unit-test suites:
- `rent-schedule-escalation.spec.ts`: compounding, fixed steps, intervals, rounding, amendment rebasing, short leases, month-end anchors.
- Shared ↔ API parity test for `computeEscalationTimeline`.
- `inspection-comparison.spec.ts` and `inspection-mutation-policy.spec.ts`.
- `maintenance-transition-policy.spec.ts`.
- Updated `lease-mutation-policy.spec.ts` for escalation edits.

### Manual Verification
1. **Escalation:** create a 3-year lease at 10,000 with 10% yearly. The preview shows 10,000 / 11,000 / 12,100. After activation, the schedules tab shows months 13 and 25 at the new amounts. Run the notifications scan with a date 30 days before the anniversary and check the reminder appears.
2. **Amend + escalation:** amend rent mid-year-2 and check year-3 compounds from the amended rent.
3. **Inspection:** on a phone-width viewport, create a move-in, take or upload photos, set conditions and meters, then finalize. Edit and delete are blocked. Terminate the lease, do a move-out, then open the comparison, confirm worsened items are highlighted, and deduct from the deposit. The deposit ledger shows the linked deduction.
4. **Maintenance:** open a ticket with a photo and move it to In Progress. Resolve it as owner-borne with "create expense", and check the expense appears in Expenses and reports. Resolve another as tenant-borne with a deposit deduction.
5. **Gating:** a FREE account sees the upgrade prompt for inspections and maintenance, while escalation still works.
6. **RTL/AR:** all new screens are correct in Arabic RTL and English LTR.
