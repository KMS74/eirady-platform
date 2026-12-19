-- CreateTable
CREATE TABLE "email_dispatches" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "kind" VARCHAR(60) NOT NULL,
    "dedupe_key" VARCHAR(180) NOT NULL,
    "sent_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_dispatches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "email_dispatches_owner_id_kind_dedupe_key_key" ON "email_dispatches"("owner_id", "kind", "dedupe_key");

-- CreateIndex
CREATE INDEX "email_dispatches_owner_id_sent_at_idx" ON "email_dispatches"("owner_id", "sent_at");

-- AddForeignKey
ALTER TABLE "email_dispatches" ADD CONSTRAINT "email_dispatches_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
