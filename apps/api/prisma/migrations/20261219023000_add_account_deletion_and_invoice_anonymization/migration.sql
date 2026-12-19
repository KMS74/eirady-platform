-- AlterTable
ALTER TABLE "users" ADD COLUMN "deletion_scheduled_at" TIMESTAMPTZ(3);

-- CreateIndex
CREATE INDEX "users_deletion_scheduled_at_idx" ON "users"("deletion_scheduled_at");

-- DropForeignKey
ALTER TABLE "billing_invoices" DROP CONSTRAINT "billing_invoices_owner_id_fkey";
ALTER TABLE "billing_invoices" DROP CONSTRAINT "billing_invoices_subscription_id_owner_id_fkey";

-- AlterTable
ALTER TABLE "billing_invoices"
  ALTER COLUMN "owner_id" DROP NOT NULL,
  ALTER COLUMN "subscription_id" DROP NOT NULL,
  ADD COLUMN "customer_name" VARCHAR(180),
  ADD COLUMN "customer_email" VARCHAR(255);

-- Backfill existing invoice customer snapshots
UPDATE "billing_invoices" bi
SET
  "customer_name" = COALESCE(u."business_name", u."full_name"),
  "customer_email" = u."email"
FROM "users" u
WHERE bi."owner_id" = u."id"
  AND bi."customer_name" IS NULL;

-- AddForeignKey
ALTER TABLE "billing_invoices"
  ADD CONSTRAINT "billing_invoices_owner_id_fkey"
  FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "billing_invoices"
  ADD CONSTRAINT "billing_invoices_subscription_id_fkey"
  FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
