-- CreateEnum
CREATE TYPE "MaintenanceStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CANCELED');

-- CreateEnum
CREATE TYPE "MaintenancePriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "MaintenanceCategory" AS ENUM ('PLUMBING', 'ELECTRICAL', 'AC', 'CARPENTRY', 'PAINTING', 'APPLIANCES', 'CLEANING', 'OTHER');

-- CreateEnum
CREATE TYPE "CostBearer" AS ENUM ('OWNER', 'TENANT', 'SHARED', 'UNDECIDED');

-- AlterEnum
ALTER TYPE "AttachmentEntityType" ADD VALUE 'MAINTENANCE';

-- AlterEnum
ALTER TYPE "InspectionType" ADD VALUE 'PERIODIC';

-- DropIndex
DROP INDEX "unit_inspections_lease_id_type_key";

-- AlterTable
ALTER TABLE "attachments" ADD COLUMN     "maintenance_request_id" UUID;

-- CreateTable
CREATE TABLE "maintenance_requests" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "property_id" UUID NOT NULL,
    "unit_id" UUID,
    "lease_id" UUID,
    "source_inspection_item_id" UUID,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "category" "MaintenanceCategory" NOT NULL DEFAULT 'OTHER',
    "priority" "MaintenancePriority" NOT NULL DEFAULT 'MEDIUM',
    "status" "MaintenanceStatus" NOT NULL DEFAULT 'OPEN',
    "cost_bearer" "CostBearer" NOT NULL DEFAULT 'UNDECIDED',
    "estimated_cost" DECIMAL(14,2),
    "actual_cost" DECIMAL(14,2),
    "vendor" VARCHAR(160),
    "reported_at" DATE NOT NULL,
    "resolved_at" DATE,
    "resolution_notes" TEXT,
    "expense_id" UUID,
    "deposit_transaction_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "maintenance_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_requests_expense_id_key" ON "maintenance_requests"("expense_id");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_requests_deposit_transaction_id_key" ON "maintenance_requests"("deposit_transaction_id");

-- CreateIndex
CREATE INDEX "maintenance_requests_owner_id_status_priority_reported_at_idx" ON "maintenance_requests"("owner_id", "status", "priority", "reported_at");

-- CreateIndex
CREATE INDEX "maintenance_requests_owner_id_property_id_status_idx" ON "maintenance_requests"("owner_id", "property_id", "status");

-- CreateIndex
CREATE INDEX "maintenance_requests_owner_id_unit_id_status_idx" ON "maintenance_requests"("owner_id", "unit_id", "status");

-- CreateIndex
CREATE INDEX "maintenance_requests_owner_id_lease_id_idx" ON "maintenance_requests"("owner_id", "lease_id");

-- CreateIndex
CREATE INDEX "maintenance_requests_source_inspection_item_id_idx" ON "maintenance_requests"("source_inspection_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_requests_id_owner_id_key" ON "maintenance_requests"("id", "owner_id");

-- CreateIndex
CREATE INDEX "attachments_maintenance_request_id_idx" ON "attachments"("maintenance_request_id");

-- CreateIndex
CREATE INDEX "unit_inspections_lease_id_type_idx" ON "unit_inspections"("lease_id", "type");

-- Partial unique index: at most 1 MOVE_IN and 1 MOVE_OUT per lease, unlimited PERIODIC
CREATE UNIQUE INDEX "unit_inspections_lease_move_in_out_uidx"
  ON "unit_inspections" ("lease_id", "type")
  WHERE "type" IN ('MOVE_IN', 'MOVE_OUT');

-- AddForeignKey
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_property_id_owner_id_fkey" FOREIGN KEY ("property_id", "owner_id") REFERENCES "properties"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_unit_id_owner_id_fkey" FOREIGN KEY ("unit_id", "owner_id") REFERENCES "units"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_lease_id_owner_id_fkey" FOREIGN KEY ("lease_id", "owner_id") REFERENCES "leases"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_source_inspection_item_id_fkey" FOREIGN KEY ("source_inspection_item_id") REFERENCES "inspection_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_expense_id_fkey" FOREIGN KEY ("expense_id") REFERENCES "expenses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_requests" ADD CONSTRAINT "maintenance_requests_deposit_transaction_id_fkey" FOREIGN KEY ("deposit_transaction_id") REFERENCES "deposit_transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_maintenance_request_id_fkey" FOREIGN KEY ("maintenance_request_id") REFERENCES "maintenance_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;
