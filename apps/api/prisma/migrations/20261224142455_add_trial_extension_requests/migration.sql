-- CreateEnum
CREATE TYPE "TrialExtensionRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'DECLINED');

-- CreateTable
CREATE TABLE "trial_extension_requests" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "reference_code" VARCHAR(32) NOT NULL,
    "status" "TrialExtensionRequestStatus" NOT NULL DEFAULT 'PENDING',
    "note" VARCHAR(1000),
    "contact_phone" VARCHAR(40),
    "active_properties_at_request" INTEGER NOT NULL DEFAULT 0,
    "active_units_at_request" INTEGER NOT NULL DEFAULT 0,
    "review_token_hash" VARCHAR(64) NOT NULL,
    "review_token_expires_at" TIMESTAMPTZ(3) NOT NULL,
    "granted_days" INTEGER,
    "granted_trial_ends_at" TIMESTAMPTZ(3),
    "decision_note" VARCHAR(500),
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "trial_extension_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "trial_extension_requests_reference_code_key" ON "trial_extension_requests"("reference_code");

-- CreateIndex
CREATE UNIQUE INDEX "trial_extension_requests_review_token_hash_key" ON "trial_extension_requests"("review_token_hash");

-- CreateIndex
CREATE INDEX "trial_extension_requests_owner_id_status_idx" ON "trial_extension_requests"("owner_id", "status");

-- CreateIndex
CREATE INDEX "trial_extension_requests_owner_id_created_at_idx" ON "trial_extension_requests"("owner_id", "created_at");

-- AddForeignKey
ALTER TABLE "trial_extension_requests" ADD CONSTRAINT "trial_extension_requests_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
