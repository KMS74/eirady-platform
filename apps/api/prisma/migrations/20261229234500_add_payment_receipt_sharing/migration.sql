-- AlterTable
ALTER TABLE "payments"
ADD COLUMN "receipt_share_token" VARCHAR(64),
ADD COLUMN "receipt_share_token_expires_at" TIMESTAMPTZ(3),
ADD COLUMN "receipt_shared_at" TIMESTAMPTZ(3);

-- CreateIndex
CREATE UNIQUE INDEX "payments_receipt_share_token_key" ON "payments"("receipt_share_token");
