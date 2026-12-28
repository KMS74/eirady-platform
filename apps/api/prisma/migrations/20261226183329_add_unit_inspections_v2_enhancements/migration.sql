-- AlterTable
ALTER TABLE "attachments" ADD COLUMN     "inspection_addendum_id" UUID;

-- AlterTable
ALTER TABLE "inspection_items" ADD COLUMN     "estimated_repair_cost" DECIMAL(14,2),
ADD COLUMN     "quantity" INTEGER,
ADD COLUMN     "room" VARCHAR(80);

-- AlterTable
ALTER TABLE "unit_inspections" ADD COLUMN     "last_reopen_reason" TEXT,
ADD COLUMN     "last_reopened_at" TIMESTAMPTZ(3),
ADD COLUMN     "original_finalized_at" TIMESTAMPTZ(3),
ADD COLUMN     "revision_number" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "inspection_addendums" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "inspection_id" UUID NOT NULL,
    "note" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inspection_addendums_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "inspection_addendums_inspection_id_created_at_idx" ON "inspection_addendums"("inspection_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "inspection_addendums_id_owner_id_key" ON "inspection_addendums"("id", "owner_id");

-- CreateIndex
CREATE INDEX "attachments_inspection_addendum_id_idx" ON "attachments"("inspection_addendum_id");

-- AddForeignKey
ALTER TABLE "inspection_addendums" ADD CONSTRAINT "inspection_addendums_inspection_id_owner_id_fkey" FOREIGN KEY ("inspection_id", "owner_id") REFERENCES "unit_inspections"("id", "owner_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attachments" ADD CONSTRAINT "attachments_inspection_addendum_id_fkey" FOREIGN KEY ("inspection_addendum_id") REFERENCES "inspection_addendums"("id") ON DELETE SET NULL ON UPDATE CASCADE;
