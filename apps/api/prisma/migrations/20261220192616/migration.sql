-- DropForeignKey
ALTER TABLE "deposit_transactions" DROP CONSTRAINT "deposit_transactions_attachment_owner_fk";

-- DropForeignKey
ALTER TABLE "expenses" DROP CONSTRAINT "expenses_attachment_owner_fk";

-- DropForeignKey
ALTER TABLE "expenses" DROP CONSTRAINT "expenses_unit_property_owner_fk";

-- DropForeignKey
ALTER TABLE "leases" DROP CONSTRAINT "leases_contract_attachment_owner_fk";

-- DropForeignKey
ALTER TABLE "payments" DROP CONSTRAINT "payments_receipt_attachment_owner_fk";
