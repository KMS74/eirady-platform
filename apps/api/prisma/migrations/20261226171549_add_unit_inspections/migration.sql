-- CreateEnum
CREATE TYPE "InspectionType" AS ENUM ('MOVE_IN', 'MOVE_OUT');

-- CreateEnum
CREATE TYPE "InspectionStatus" AS ENUM ('DRAFT', 'FINALIZED');

-- CreateEnum
CREATE TYPE "ItemCondition" AS ENUM ('GOOD', 'FAIR', 'DAMAGED', 'MISSING', 'NOT_APPLICABLE');

-- AlterEnum
ALTER TYPE "AttachmentEntityType" ADD VALUE 'INSPECTION';

-- AlterTable
ALTER TABLE "attachments" ADD COLUMN     "inspection_id" UUID,
ADD COLUMN     "inspection_item_id" UUID;

-- AlterTable
ALTER TABLE "deposit_transactions" ADD COLUMN     "source_inspection_id" UUID;

-- CreateTable
CREATE TABLE "unit_inspections" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "unit_id" UUID NOT NULL,
    "lease_id" UUID NOT NULL,
    "type" "InspectionType" NOT NULL,
    "status" "InspectionStatus" NOT NULL DEFAULT 'DRAFT',
    "inspected_at" DATE NOT NULL,
    "electricity_meter" DECIMAL(14,2),
    "water_meter" DECIMAL(14,2),
    "gas_meter" DECIMAL(14,2),
    "keys_count" INTEGER,
    "general_notes" TEXT,
    "finalized_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "unit_inspections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inspection_items" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "inspection_id" UUID NOT NULL,
    "area_key" VARCHAR(60) NOT NULL,
    "label" VARCHAR(120) NOT NULL,
    "condition" "ItemCondition" NOT NULL DEFAULT 'GOOD',
    "notes" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "inspection_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "unit_inspections_owner_id_unit_id_inspected_at_idx" ON "unit_inspections"("owner_id", "unit_id", "inspected_at");

-- CreateIndex
CREATE UNIQUE INDEX "unit_inspections_id_owner_id_key" ON "unit_inspections"("id", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "unit_inspections_lease_id_type_key" ON "unit_inspections"("lease_id", "type");

-- CreateIndex
CREATE INDEX "inspection_items_inspection_id_sort_order_idx" ON "inspection_items"("inspection_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "inspection_items_id_owner_id_key" ON "inspection_items"("id", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "inspection_items_inspection_id_area_key_key" ON "inspection_items"("inspection_id", "area_key");

-- CreateIndex
CREATE INDEX "attachments_inspection_id_idx" ON "attachments"("inspection_id");

-- CreateIndex
CREATE INDEX "attachments_inspection_item_id_idx" ON "attachments"("inspection_item_id");

-- CreateIndex
CREATE INDEX "deposit_transactions_source_inspection_id_idx" ON "deposit_transactions"("source_inspection_id");

-- AddForeignKey
ALTER TABLE "deposit_transactions" ADD CONSTRAINT "deposit_transactions_source_inspection_id_owner_id_fkey" FOREIGN KEY ("source_inspection_id", "owner_id") REFERENCES "unit_inspections"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "unit_inspections" ADD CONSTRAINT "unit_inspections_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "unit_inspections" ADD CONSTRAINT "unit_inspections_unit_id_owner_id_fkey" FOREIGN KEY ("unit_id", "owner_id") REFERENCES "units"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "unit_inspections" ADD CONSTRAINT "unit_inspections_lease_id_owner_id_fkey" FOREIGN KEY ("lease_id", "owner_id") REFERENCES "leases"("id", "owner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspection_items" ADD CONSTRAINT "inspection_items_inspection_id_owner_id_fkey" FOREIGN KEY ("inspection_id", "owner_id") REFERENCES "unit_inspections"("id", "owner_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_inspection_id_fkey" FOREIGN KEY ("inspection_id") REFERENCES "unit_inspections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_inspection_item_id_fkey" FOREIGN KEY ("inspection_item_id") REFERENCES "inspection_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;
