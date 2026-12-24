-- AlterTable
ALTER TABLE "trial_extension_requests" ADD COLUMN     "favorite_features" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "improvement_feedback" VARCHAR(1000),
ADD COLUMN     "purchase_intent" VARCHAR(32),
ADD COLUMN     "rating" INTEGER;
