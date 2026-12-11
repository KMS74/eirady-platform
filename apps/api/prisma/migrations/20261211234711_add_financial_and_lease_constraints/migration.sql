-- Enable btree_gist for combining UUID equality with daterange overlap exclusions
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Prevent overlapping ACTIVE leases on the same unit and enforce lease invariants
ALTER TABLE "leases"
  ADD CONSTRAINT "leases_valid_date_range" CHECK ("end_date" >= "start_date"),
  ADD CONSTRAINT "leases_due_day_bounds" CHECK ("due_day" BETWEEN 1 AND 31),
  ADD CONSTRAINT "leases_positive_rent" CHECK ("monthly_rent" > 0),
  ADD CONSTRAINT "leases_non_negative_deposit" CHECK ("security_deposit" >= 0),
  ADD CONSTRAINT "leases_no_overlapping_active_per_unit"
  EXCLUDE USING gist (
    "unit_id" WITH =,
    daterange("start_date", "end_date", '[]') WITH &&
  )
  WHERE ("status" = 'ACTIVE');

-- Enforce monetary positivity and valid date ranges across financial tables
ALTER TABLE "units"
  ADD CONSTRAINT "units_positive_area" CHECK ("area_sqm" IS NULL OR "area_sqm" > 0);

ALTER TABLE "rent_amendments"
  ADD CONSTRAINT "rent_amendments_positive_rents" CHECK ("previous_rent" > 0 AND "new_rent" > 0);

ALTER TABLE "rent_schedules"
  ADD CONSTRAINT "rent_schedules_valid_period" CHECK ("period_end" >= "period_start"),
  ADD CONSTRAINT "rent_schedules_positive_amount" CHECK ("amount_due" > 0);

ALTER TABLE "payments"
  ADD CONSTRAINT "payments_positive_amount" CHECK ("amount" > 0);

ALTER TABLE "payment_allocations"
  ADD CONSTRAINT "payment_allocations_positive_amount" CHECK ("amount" > 0);

ALTER TABLE "deposit_transactions"
  ADD CONSTRAINT "deposit_transactions_positive_amount" CHECK ("amount" > 0);

ALTER TABLE "expenses"
  ADD CONSTRAINT "expenses_positive_amount" CHECK ("amount" > 0);

ALTER TABLE "attachments"
  ADD CONSTRAINT "attachments_positive_size" CHECK ("size_bytes" > 0);

-- Enforce cross-owner and cross-property composite foreign keys on optional relations (PostgreSQL MATCH SIMPLE)
ALTER TABLE "expenses"
  ADD CONSTRAINT "expenses_unit_property_owner_fk"
  FOREIGN KEY ("unit_id", "property_id", "owner_id")
  REFERENCES "units"("id", "property_id", "owner_id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "leases"
  ADD CONSTRAINT "leases_contract_attachment_owner_fk"
  FOREIGN KEY ("contract_attachment_id", "owner_id")
  REFERENCES "attachments"("id", "owner_id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "payments"
  ADD CONSTRAINT "payments_receipt_attachment_owner_fk"
  FOREIGN KEY ("receipt_attachment_id", "owner_id")
  REFERENCES "attachments"("id", "owner_id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "deposit_transactions"
  ADD CONSTRAINT "deposit_transactions_attachment_owner_fk"
  FOREIGN KEY ("attachment_id", "owner_id")
  REFERENCES "attachments"("id", "owner_id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "expenses"
  ADD CONSTRAINT "expenses_attachment_owner_fk"
  FOREIGN KEY ("attachment_id", "owner_id")
  REFERENCES "attachments"("id", "owner_id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
