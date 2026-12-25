-- CreateEnum
CREATE TYPE "RentEscalationType" AS ENUM ('NONE', 'PERCENT', 'FIXED_AMOUNT');

-- CreateEnum
CREATE TYPE "RentRoundingMode" AS ENUM ('NONE', 'NEAREST_1', 'NEAREST_5', 'NEAREST_10');

-- AlterTable
ALTER TABLE "leases"
ADD COLUMN "escalation_type" "RentEscalationType" NOT NULL DEFAULT 'NONE',
ADD COLUMN "escalation_value" DECIMAL(14,2),
ADD COLUMN "escalation_interval_months" INTEGER NOT NULL DEFAULT 12,
ADD COLUMN "escalation_rounding" "RentRoundingMode" NOT NULL DEFAULT 'NEAREST_1';
