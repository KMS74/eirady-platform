-- Add checkout session resume URL and explicit expiration window
ALTER TABLE "billing_invoices"
  ADD COLUMN "checkout_url" TEXT,
  ADD COLUMN "expires_at" TIMESTAMPTZ(3);

-- Clean up any legacy/duplicate PENDING invoices before enforcing one-pending-per-owner
UPDATE "billing_invoices"
SET "status" = 'EXPIRED', "updated_at" = NOW()
WHERE "status" = 'PENDING';

-- Index for scheduled and lazy expiry sweeps
CREATE INDEX "billing_invoices_status_expires_at_idx"
  ON "billing_invoices" ("status", "expires_at");

-- Guarantee at most ONE active PENDING checkout invoice per owner (race-condition proof)
CREATE UNIQUE INDEX "billing_invoices_one_pending_per_owner_idx"
  ON "billing_invoices" ("owner_id")
  WHERE ("status" = 'PENDING' AND "owner_id" IS NOT NULL);
