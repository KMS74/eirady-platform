-- CreateEnum
CREATE TYPE "ContactInquiryTopic" AS ENUM ('GENERAL', 'SALES_DEMO', 'PILOT_EXTENSION', 'BILLING_SUPPORT', 'TECHNICAL_SUPPORT', 'PARTNERSHIP');

-- CreateEnum
CREATE TYPE "ContactPortfolioSize" AS ENUM ('UNITS_1_3', 'UNITS_4_15', 'UNITS_16_50', 'UNITS_50_PLUS');

-- CreateEnum
CREATE TYPE "ContactInquiryStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'RESOLVED', 'SPAM');

-- CreateTable
CREATE TABLE "contact_inquiries" (
    "id" UUID NOT NULL,
    "reference_code" VARCHAR(32) NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(30),
    "topic" "ContactInquiryTopic" NOT NULL DEFAULT 'GENERAL',
    "portfolio_size" "ContactPortfolioSize",
    "subject" VARCHAR(160) NOT NULL,
    "message" TEXT NOT NULL,
    "locale" VARCHAR(5) NOT NULL DEFAULT 'ar',
    "status" "ContactInquiryStatus" NOT NULL DEFAULT 'NEW',
    "ip_address" VARCHAR(64),
    "user_agent" VARCHAR(255),
    "owner_notified" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_inquiries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "contact_inquiries_reference_code_key" ON "contact_inquiries"("reference_code");

-- CreateIndex
CREATE INDEX "contact_inquiries_email_idx" ON "contact_inquiries"("email");

-- CreateIndex
CREATE INDEX "contact_inquiries_status_created_at_idx" ON "contact_inquiries"("status", "created_at");
