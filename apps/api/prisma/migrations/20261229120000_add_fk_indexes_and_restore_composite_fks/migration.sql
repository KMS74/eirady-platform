-- Forward-only zero-downtime migration:
-- 1. Restores cross-tenant & cross-property composite foreign keys (C3) using NOT VALID + VALIDATE CONSTRAINT
-- 2. Adds missing indexes on 11 foreign-key columns (H3)
-- 3. Adds nullable notifications.dedupe_key + unique (owner_id, dedupe_key) index for race-safe alert deduplication (L4)

-- DropForeignKey (single-column FKs replaced by tenant-scoped composite FKs)
ALTER TABLE "leases" DROP CONSTRAINT "leases_contract_attachment_id_fkey";
ALTER TABLE "payments" DROP CONSTRAINT "payments_receipt_attachment_id_fkey";
ALTER TABLE "deposit_transactions" DROP CONSTRAINT "deposit_transactions_attachment_id_fkey";
ALTER TABLE "unit_inspections" DROP CONSTRAINT "unit_inspections_tenant_signature_attachment_id_fkey";
ALTER TABLE "expenses" DROP CONSTRAINT "expenses_unit_id_fkey";
ALTER TABLE "expenses" DROP CONSTRAINT "expenses_attachment_id_fkey";

-- AlterTable (metadata-only nullable column addition)
ALTER TABLE "notifications" ADD COLUMN "dedupe_key" VARCHAR(180);

-- CreateIndex
CREATE INDEX "leases_contract_attachment_id_owner_id_idx" ON "leases"("contract_attachment_id", "owner_id");
CREATE INDEX "rent_amendments_created_by_user_id_idx" ON "rent_amendments"("created_by_user_id");
CREATE INDEX "rent_schedules_unit_id_owner_id_idx" ON "rent_schedules"("unit_id", "owner_id");
CREATE INDEX "payments_receipt_attachment_id_owner_id_idx" ON "payments"("receipt_attachment_id", "owner_id");
CREATE INDEX "payments_reversed_by_user_id_idx" ON "payments"("reversed_by_user_id");
CREATE INDEX "deposit_transactions_attachment_id_owner_id_idx" ON "deposit_transactions"("attachment_id", "owner_id");
CREATE INDEX "deposit_transactions_reversed_by_user_id_idx" ON "deposit_transactions"("reversed_by_user_id");
CREATE INDEX "unit_inspections_tenant_signature_attachment_id_owner_id_idx" ON "unit_inspections"("tenant_signature_attachment_id", "owner_id");
CREATE INDEX "expenses_unit_id_property_id_owner_id_idx" ON "expenses"("unit_id", "property_id", "owner_id");
CREATE INDEX "expenses_attachment_id_owner_id_idx" ON "expenses"("attachment_id", "owner_id");
CREATE INDEX "expenses_reversed_by_user_id_idx" ON "expenses"("reversed_by_user_id");
CREATE INDEX "attachments_uploaded_by_user_id_idx" ON "attachments"("uploaded_by_user_id");
CREATE UNIQUE INDEX "notifications_owner_id_dedupe_key_key" ON "notifications"("owner_id", "dedupe_key");
CREATE INDEX "audit_logs_actor_user_id_idx" ON "audit_logs"("actor_user_id");
CREATE INDEX "billing_invoices_subscription_id_idx" ON "billing_invoices"("subscription_id");

-- AddForeignKey (NOT VALID + VALIDATE CONSTRAINT to minimize table lock contention)
ALTER TABLE "leases"
  ADD CONSTRAINT "leases_contract_attachment_id_owner_id_fkey"
  FOREIGN KEY ("contract_attachment_id", "owner_id")
  REFERENCES "attachments"("id", "owner_id")
  ON DELETE RESTRICT ON UPDATE CASCADE NOT VALID;
ALTER TABLE "leases" VALIDATE CONSTRAINT "leases_contract_attachment_id_owner_id_fkey";

ALTER TABLE "payments"
  ADD CONSTRAINT "payments_receipt_attachment_id_owner_id_fkey"
  FOREIGN KEY ("receipt_attachment_id", "owner_id")
  REFERENCES "attachments"("id", "owner_id")
  ON DELETE RESTRICT ON UPDATE CASCADE NOT VALID;
ALTER TABLE "payments" VALIDATE CONSTRAINT "payments_receipt_attachment_id_owner_id_fkey";

ALTER TABLE "deposit_transactions"
  ADD CONSTRAINT "deposit_transactions_attachment_id_owner_id_fkey"
  FOREIGN KEY ("attachment_id", "owner_id")
  REFERENCES "attachments"("id", "owner_id")
  ON DELETE RESTRICT ON UPDATE CASCADE NOT VALID;
ALTER TABLE "deposit_transactions" VALIDATE CONSTRAINT "deposit_transactions_attachment_id_owner_id_fkey";

ALTER TABLE "unit_inspections"
  ADD CONSTRAINT "unit_inspections_tenant_signature_attachment_id_owner_id_fkey"
  FOREIGN KEY ("tenant_signature_attachment_id", "owner_id")
  REFERENCES "attachments"("id", "owner_id")
  ON DELETE RESTRICT ON UPDATE CASCADE NOT VALID;
ALTER TABLE "unit_inspections" VALIDATE CONSTRAINT "unit_inspections_tenant_signature_attachment_id_owner_id_fkey";

ALTER TABLE "expenses"
  ADD CONSTRAINT "expenses_unit_id_property_id_owner_id_fkey"
  FOREIGN KEY ("unit_id", "property_id", "owner_id")
  REFERENCES "units"("id", "property_id", "owner_id")
  ON DELETE RESTRICT ON UPDATE CASCADE NOT VALID;
ALTER TABLE "expenses" VALIDATE CONSTRAINT "expenses_unit_id_property_id_owner_id_fkey";

ALTER TABLE "expenses"
  ADD CONSTRAINT "expenses_attachment_id_owner_id_fkey"
  FOREIGN KEY ("attachment_id", "owner_id")
  REFERENCES "attachments"("id", "owner_id")
  ON DELETE RESTRICT ON UPDATE CASCADE NOT VALID;
ALTER TABLE "expenses" VALIDATE CONSTRAINT "expenses_attachment_id_owner_id_fkey";
