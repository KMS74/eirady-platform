-- CreateEnum
CREATE TYPE "PlanCode" AS ENUM ('FREE', 'STARTER', 'PRO', 'BUSINESS');

-- CreateEnum
CREATE TYPE "BillingInterval" AS ENUM ('MONTHLY', 'ANNUAL');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "BillingInvoiceStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'EXPIRED');

-- AlterTable
ALTER TABLE "users" ADD COLUMN "business_name" VARCHAR(180);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "plan" "PlanCode" NOT NULL DEFAULT 'PRO',
    "interval" "BillingInterval",
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'TRIALING',
    "trial_ends_at" TIMESTAMPTZ(3),
    "current_period_start" TIMESTAMPTZ(3),
    "current_period_end" TIMESTAMPTZ(3),
    "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
    "provider" VARCHAR(30) NOT NULL DEFAULT 'paymob',
    "provider_ref" VARCHAR(120),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_invoices" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "subscription_id" UUID NOT NULL,
    "number" VARCHAR(32) NOT NULL,
    "plan" "PlanCode" NOT NULL,
    "interval" "BillingInterval" NOT NULL,
    "list_price" DECIMAL(14,2) NOT NULL,
    "credit_applied" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'EGP',
    "status" "BillingInvoiceStatus" NOT NULL DEFAULT 'PENDING',
    "provider" VARCHAR(30) NOT NULL DEFAULT 'paymob',
    "provider_order_id" VARCHAR(120),
    "provider_txn_id" VARCHAR(120),
    "payment_method_label" VARCHAR(60),
    "period_start" TIMESTAMPTZ(3),
    "period_end" TIMESTAMPTZ(3),
    "paid_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "billing_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_webhook_events" (
    "id" UUID NOT NULL,
    "provider" VARCHAR(30) NOT NULL,
    "event_key" VARCHAR(160) NOT NULL,
    "payload" JSONB NOT NULL,
    "hmac_valid" BOOLEAN NOT NULL,
    "processed_at" TIMESTAMPTZ(3),
    "error_note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "billing_webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_owner_id_key" ON "subscriptions"("owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_id_owner_id_key" ON "subscriptions"("id", "owner_id");

-- CreateIndex
CREATE INDEX "subscriptions_status_trial_ends_at_idx" ON "subscriptions"("status", "trial_ends_at");

-- CreateIndex
CREATE INDEX "subscriptions_status_current_period_end_idx" ON "subscriptions"("status", "current_period_end");

-- CreateIndex
CREATE UNIQUE INDEX "billing_invoices_number_key" ON "billing_invoices"("number");

-- CreateIndex
CREATE UNIQUE INDEX "billing_invoices_provider_order_id_key" ON "billing_invoices"("provider_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "billing_invoices_provider_txn_id_key" ON "billing_invoices"("provider_txn_id");

-- CreateIndex
CREATE UNIQUE INDEX "billing_invoices_id_owner_id_key" ON "billing_invoices"("id", "owner_id");

-- CreateIndex
CREATE INDEX "billing_invoices_owner_id_created_at_idx" ON "billing_invoices"("owner_id", "created_at");

-- CreateIndex
CREATE INDEX "billing_invoices_owner_id_status_idx" ON "billing_invoices"("owner_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "billing_webhook_events_event_key_key" ON "billing_webhook_events"("event_key");

-- CreateIndex
CREATE INDEX "billing_webhook_events_provider_created_at_idx" ON "billing_webhook_events"("provider", "created_at");

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_invoices" ADD CONSTRAINT "billing_invoices_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_invoices" ADD CONSTRAINT "billing_invoices_subscription_id_owner_id_fkey" FOREIGN KEY ("subscription_id", "owner_id") REFERENCES "subscriptions"("id", "owner_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Financial & Period Integrity Constraints
ALTER TABLE "billing_invoices"
  ADD CONSTRAINT "billing_invoices_non_negative_prices" CHECK ("list_price" >= 0 AND "credit_applied" >= 0),
  ADD CONSTRAINT "billing_invoices_positive_amount" CHECK ("amount" > 0),
  ADD CONSTRAINT "billing_invoices_valid_period" CHECK ("period_end" IS NULL OR "period_start" IS NULL OR "period_end" > "period_start");

-- Backfill existing users with a fresh 14-day Pro trial subscription
INSERT INTO "subscriptions" (
    "id",
    "owner_id",
    "plan",
    "status",
    "trial_ends_at",
    "cancel_at_period_end",
    "provider",
    "created_at",
    "updated_at"
)
SELECT
    gen_random_uuid(),
    u."id",
    'PRO'::"PlanCode",
    'TRIALING'::"SubscriptionStatus",
    NOW() + INTERVAL '14 days',
    false,
    'paymob',
    NOW(),
    NOW()
FROM "users" u
WHERE NOT EXISTS (
    SELECT 1 FROM "subscriptions" s WHERE s."owner_id" = u."id"
);
