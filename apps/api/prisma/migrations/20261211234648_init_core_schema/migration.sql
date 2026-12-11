-- CreateEnum
CREATE TYPE "PropertyType" AS ENUM ('RESIDENTIAL_BUILDING', 'APARTMENT', 'VILLA', 'COMMERCIAL', 'MIXED_USE', 'OTHER');

-- CreateEnum
CREATE TYPE "PropertyStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "UnitType" AS ENUM ('APARTMENT', 'STUDIO', 'DUPLEX', 'PENTHOUSE', 'VILLA', 'SHOP', 'OFFICE', 'WAREHOUSE', 'OTHER');

-- CreateEnum
CREATE TYPE "UnitAdministrativeStatus" AS ENUM ('ACTIVE', 'MAINTENANCE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "LeaseStatus" AS ENUM ('DRAFT', 'ACTIVE', 'EXPIRED', 'TERMINATED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'INSTAPAY', 'BANK_TRANSFER', 'OTHER');

-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('POSTED', 'REVERSED');

-- CreateEnum
CREATE TYPE "DepositTransactionType" AS ENUM ('COLLECTION', 'DEDUCTION', 'REFUND');

-- CreateEnum
CREATE TYPE "ExpenseCategory" AS ENUM ('MAINTENANCE', 'REPAIRS', 'UTILITIES', 'CLEANING', 'PROPERTY_FEES', 'TAXES_AND_GOV_FEES', 'OTHER');

-- CreateEnum
CREATE TYPE "AttachmentEntityType" AS ENUM ('LEASE', 'PAYMENT', 'DEPOSIT_TRANSACTION', 'EXPENSE');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('CREATE', 'UPDATE', 'ARCHIVE', 'ACTIVATE', 'TERMINATE', 'AMEND_RENT', 'ALLOCATE_PAYMENT', 'REVERSE');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "phone" VARCHAR(30),
    "preferred_language" VARCHAR(5) NOT NULL DEFAULT 'ar',
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'Africa/Cairo',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "replaced_by_token_id" UUID,
    "user_agent" VARCHAR(500),
    "ip_address" VARCHAR(64),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "properties" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "name" VARCHAR(180) NOT NULL,
    "property_type" "PropertyType" NOT NULL,
    "address" VARCHAR(300) NOT NULL,
    "city" VARCHAR(100) NOT NULL,
    "district" VARCHAR(100),
    "description" TEXT,
    "status" "PropertyStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "units" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_number" VARCHAR(60) NOT NULL,
    "floor" VARCHAR(30),
    "unit_type" "UnitType" NOT NULL,
    "area_sqm" DECIMAL(10,2),
    "notes" TEXT,
    "administrative_status" "UnitAdministrativeStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenants" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "full_name" VARCHAR(160) NOT NULL,
    "phone" VARCHAR(30) NOT NULL,
    "email" VARCHAR(255),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leases" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "monthly_rent" DECIMAL(14,2) NOT NULL,
    "due_day" INTEGER NOT NULL,
    "security_deposit" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'EGP',
    "contract_attachment_id" UUID,
    "status" "LeaseStatus" NOT NULL DEFAULT 'DRAFT',
    "terminated_at" DATE,
    "termination_reason" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "leases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rent_amendments" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "lease_id" UUID NOT NULL,
    "effective_from_period_start" DATE NOT NULL,
    "previous_rent" DECIMAL(14,2) NOT NULL,
    "new_rent" DECIMAL(14,2) NOT NULL,
    "reason" TEXT NOT NULL,
    "created_by_user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rent_amendments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rent_schedules" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "lease_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "period_start" DATE NOT NULL,
    "period_end" DATE NOT NULL,
    "due_date" DATE NOT NULL,
    "amount_due" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'EGP',
    "is_voided" BOOLEAN NOT NULL DEFAULT false,
    "voided_at" TIMESTAMPTZ(3),
    "void_reason" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "rent_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "lease_id" UUID NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'EGP',
    "payment_date" DATE NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "reference_number" VARCHAR(120),
    "notes" TEXT,
    "receipt_attachment_id" UUID,
    "status" "TransactionStatus" NOT NULL DEFAULT 'POSTED',
    "idempotency_key" VARCHAR(120),
    "reversed_at" TIMESTAMPTZ(3),
    "reversed_by_user_id" UUID,
    "reversal_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_allocations" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "rent_schedule_id" UUID NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "is_reversed" BOOLEAN NOT NULL DEFAULT false,
    "reversed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deposit_transactions" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "lease_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "type" "DepositTransactionType" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'EGP',
    "transaction_date" DATE NOT NULL,
    "payment_method" "PaymentMethod",
    "reference_number" VARCHAR(120),
    "reason" TEXT,
    "attachment_id" UUID,
    "status" "TransactionStatus" NOT NULL DEFAULT 'POSTED',
    "reversed_at" TIMESTAMPTZ(3),
    "reversed_by_user_id" UUID,
    "reversal_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "deposit_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expenses" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_id" UUID,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'EGP',
    "category" "ExpenseCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "expense_date" DATE NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "vendor" VARCHAR(160),
    "attachment_id" UUID,
    "status" "TransactionStatus" NOT NULL DEFAULT 'POSTED',
    "idempotency_key" VARCHAR(120),
    "reversed_at" TIMESTAMPTZ(3),
    "reversed_by_user_id" UUID,
    "reversal_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attachments" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "uploaded_by_user_id" UUID NOT NULL,
    "entity_type" "AttachmentEntityType" NOT NULL,
    "original_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(120) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "storage_bucket" VARCHAR(120) NOT NULL,
    "storage_key" VARCHAR(500) NOT NULL,
    "checksum_sha256" VARCHAR(64),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "type" VARCHAR(80) NOT NULL,
    "title_ar" VARCHAR(200) NOT NULL,
    "title_en" VARCHAR(200) NOT NULL,
    "body_ar" TEXT NOT NULL,
    "body_en" TEXT NOT NULL,
    "entity_type" VARCHAR(60),
    "entity_id" UUID,
    "read_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "actor_user_id" UUID,
    "entity_type" VARCHAR(60) NOT NULL,
    "entity_id" UUID NOT NULL,
    "action" "AuditAction" NOT NULL,
    "before_snapshot" JSONB,
    "after_snapshot" JSONB,
    "reason" TEXT,
    "ip_address" VARCHAR(64),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_revoked_at_idx" ON "refresh_tokens"("user_id", "revoked_at");

-- CreateIndex
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens"("expires_at");

-- CreateIndex
CREATE INDEX "properties_owner_id_status_idx" ON "properties"("owner_id", "status");

-- CreateIndex
CREATE INDEX "properties_owner_id_city_idx" ON "properties"("owner_id", "city");

-- CreateIndex
CREATE UNIQUE INDEX "properties_id_owner_id_key" ON "properties"("id", "owner_id");

-- CreateIndex
CREATE INDEX "units_owner_id_property_id_idx" ON "units"("owner_id", "property_id");

-- CreateIndex
CREATE INDEX "units_owner_id_administrative_status_idx" ON "units"("owner_id", "administrative_status");

-- CreateIndex
CREATE UNIQUE INDEX "units_id_owner_id_key" ON "units"("id", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "units_id_property_id_owner_id_key" ON "units"("id", "property_id", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "units_property_id_unit_number_key" ON "units"("property_id", "unit_number");

-- CreateIndex
CREATE INDEX "tenants_owner_id_full_name_idx" ON "tenants"("owner_id", "full_name");

-- CreateIndex
CREATE INDEX "tenants_owner_id_phone_idx" ON "tenants"("owner_id", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "tenants_id_owner_id_key" ON "tenants"("id", "owner_id");

-- CreateIndex
CREATE INDEX "leases_owner_id_status_idx" ON "leases"("owner_id", "status");

-- CreateIndex
CREATE INDEX "leases_unit_id_status_start_date_end_date_idx" ON "leases"("unit_id", "status", "start_date", "end_date");

-- CreateIndex
CREATE INDEX "leases_tenant_id_status_idx" ON "leases"("tenant_id", "status");

-- CreateIndex
CREATE INDEX "leases_property_id_status_idx" ON "leases"("property_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "leases_id_owner_id_key" ON "leases"("id", "owner_id");

-- CreateIndex
CREATE INDEX "rent_amendments_owner_id_lease_id_effective_from_period_sta_idx" ON "rent_amendments"("owner_id", "lease_id", "effective_from_period_start");

-- CreateIndex
CREATE INDEX "rent_schedules_owner_id_is_voided_due_date_idx" ON "rent_schedules"("owner_id", "is_voided", "due_date");

-- CreateIndex
CREATE INDEX "rent_schedules_lease_id_due_date_idx" ON "rent_schedules"("lease_id", "due_date");

-- CreateIndex
CREATE INDEX "rent_schedules_tenant_id_is_voided_due_date_idx" ON "rent_schedules"("tenant_id", "is_voided", "due_date");

-- CreateIndex
CREATE UNIQUE INDEX "rent_schedules_id_owner_id_key" ON "rent_schedules"("id", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "rent_schedules_lease_id_period_start_key" ON "rent_schedules"("lease_id", "period_start");

-- CreateIndex
CREATE INDEX "payments_owner_id_status_payment_date_idx" ON "payments"("owner_id", "status", "payment_date");

-- CreateIndex
CREATE INDEX "payments_lease_id_status_payment_date_idx" ON "payments"("lease_id", "status", "payment_date");

-- CreateIndex
CREATE INDEX "payments_tenant_id_status_payment_date_idx" ON "payments"("tenant_id", "status", "payment_date");

-- CreateIndex
CREATE UNIQUE INDEX "payments_id_owner_id_key" ON "payments"("id", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_owner_id_idempotency_key_key" ON "payments"("owner_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "payment_allocations_rent_schedule_id_is_reversed_idx" ON "payment_allocations"("rent_schedule_id", "is_reversed");

-- CreateIndex
CREATE INDEX "payment_allocations_payment_id_is_reversed_idx" ON "payment_allocations"("payment_id", "is_reversed");

-- CreateIndex
CREATE INDEX "payment_allocations_owner_id_is_reversed_idx" ON "payment_allocations"("owner_id", "is_reversed");

-- CreateIndex
CREATE INDEX "deposit_transactions_owner_id_lease_id_status_idx" ON "deposit_transactions"("owner_id", "lease_id", "status");

-- CreateIndex
CREATE INDEX "expenses_owner_id_status_expense_date_idx" ON "expenses"("owner_id", "status", "expense_date");

-- CreateIndex
CREATE INDEX "expenses_property_id_status_expense_date_idx" ON "expenses"("property_id", "status", "expense_date");

-- CreateIndex
CREATE INDEX "expenses_owner_id_category_idx" ON "expenses"("owner_id", "category");

-- CreateIndex
CREATE UNIQUE INDEX "expenses_owner_id_idempotency_key_key" ON "expenses"("owner_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "attachments_owner_id_entity_type_idx" ON "attachments"("owner_id", "entity_type");

-- CreateIndex
CREATE UNIQUE INDEX "attachments_id_owner_id_key" ON "attachments"("id", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "attachments_storage_bucket_storage_key_key" ON "attachments"("storage_bucket", "storage_key");

-- CreateIndex
CREATE INDEX "notifications_owner_id_read_at_created_at_idx" ON "notifications"("owner_id", "read_at", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_owner_id_entity_type_entity_id_created_at_idx" ON "audit_logs"("owner_id", "entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_owner_id_created_at_idx" ON "audit_logs"("owner_id", "created_at");

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "properties" ADD CONSTRAINT "properties_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "units" ADD CONSTRAINT "units_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "units" ADD CONSTRAINT "units_property_id_owner_id_fkey" FOREIGN KEY ("property_id", "owner_id") REFERENCES "properties"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_property_id_owner_id_fkey" FOREIGN KEY ("property_id", "owner_id") REFERENCES "properties"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_unit_id_property_id_owner_id_fkey" FOREIGN KEY ("unit_id", "property_id", "owner_id") REFERENCES "units"("id", "property_id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_tenant_id_owner_id_fkey" FOREIGN KEY ("tenant_id", "owner_id") REFERENCES "tenants"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_contract_attachment_id_fkey" FOREIGN KEY ("contract_attachment_id") REFERENCES "attachments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rent_amendments" ADD CONSTRAINT "rent_amendments_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rent_amendments" ADD CONSTRAINT "rent_amendments_lease_id_owner_id_fkey" FOREIGN KEY ("lease_id", "owner_id") REFERENCES "leases"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rent_amendments" ADD CONSTRAINT "rent_amendments_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rent_schedules" ADD CONSTRAINT "rent_schedules_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rent_schedules" ADD CONSTRAINT "rent_schedules_lease_id_owner_id_fkey" FOREIGN KEY ("lease_id", "owner_id") REFERENCES "leases"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rent_schedules" ADD CONSTRAINT "rent_schedules_tenant_id_owner_id_fkey" FOREIGN KEY ("tenant_id", "owner_id") REFERENCES "tenants"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rent_schedules" ADD CONSTRAINT "rent_schedules_unit_id_owner_id_fkey" FOREIGN KEY ("unit_id", "owner_id") REFERENCES "units"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_tenant_id_owner_id_fkey" FOREIGN KEY ("tenant_id", "owner_id") REFERENCES "tenants"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_lease_id_owner_id_fkey" FOREIGN KEY ("lease_id", "owner_id") REFERENCES "leases"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_receipt_attachment_id_fkey" FOREIGN KEY ("receipt_attachment_id") REFERENCES "attachments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_reversed_by_user_id_fkey" FOREIGN KEY ("reversed_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_payment_id_owner_id_fkey" FOREIGN KEY ("payment_id", "owner_id") REFERENCES "payments"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_rent_schedule_id_owner_id_fkey" FOREIGN KEY ("rent_schedule_id", "owner_id") REFERENCES "rent_schedules"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_transactions" ADD CONSTRAINT "deposit_transactions_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_transactions" ADD CONSTRAINT "deposit_transactions_lease_id_owner_id_fkey" FOREIGN KEY ("lease_id", "owner_id") REFERENCES "leases"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_transactions" ADD CONSTRAINT "deposit_transactions_tenant_id_owner_id_fkey" FOREIGN KEY ("tenant_id", "owner_id") REFERENCES "tenants"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_transactions" ADD CONSTRAINT "deposit_transactions_attachment_id_fkey" FOREIGN KEY ("attachment_id") REFERENCES "attachments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "deposit_transactions" ADD CONSTRAINT "deposit_transactions_reversed_by_user_id_fkey" FOREIGN KEY ("reversed_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_property_id_owner_id_fkey" FOREIGN KEY ("property_id", "owner_id") REFERENCES "properties"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_attachment_id_fkey" FOREIGN KEY ("attachment_id") REFERENCES "attachments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_reversed_by_user_id_fkey" FOREIGN KEY ("reversed_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_uploaded_by_user_id_fkey" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
