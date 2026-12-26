-- AlterTable
ALTER TABLE "unit_inspections" ADD COLUMN     "electricity_card_balance" DECIMAL(14,2),
ADD COLUMN     "electricity_card_handed_over" BOOLEAN,
ADD COLUMN     "gas_card_balance" DECIMAL(14,2),
ADD COLUMN     "gas_card_handed_over" BOOLEAN,
ADD COLUMN     "share_token" VARCHAR(64),
ADD COLUMN     "share_token_expires_at" TIMESTAMPTZ(3),
ADD COLUMN     "tenant_signature_attachment_id" UUID,
ADD COLUMN     "tenant_signed_at" TIMESTAMPTZ(3),
ADD COLUMN     "tenant_signer_ip" VARCHAR(64),
ADD COLUMN     "tenant_signer_name" VARCHAR(120),
ADD COLUMN     "tenant_signer_user_agent" VARCHAR(255),
ADD COLUMN     "tenant_signoff_comment" TEXT,
ADD COLUMN     "water_card_balance" DECIMAL(14,2),
ADD COLUMN     "water_card_handed_over" BOOLEAN;

-- CreateIndex
CREATE UNIQUE INDEX "unit_inspections_share_token_key" ON "unit_inspections"("share_token");

-- AddForeignKey
ALTER TABLE "unit_inspections" ADD CONSTRAINT "unit_inspections_tenant_signature_attachment_id_fkey" FOREIGN KEY ("tenant_signature_attachment_id") REFERENCES "attachments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
