-- Forfaits et paiements Mobile Money
CREATE TYPE "public"."Plan" AS ENUM ('FREE', 'CREATOR', 'PRO', 'AGENCY');
CREATE TYPE "public"."PaymentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');

ALTER TABLE "public"."User" ADD COLUMN "plan" "public"."Plan" NOT NULL DEFAULT 'FREE',
ADD COLUMN "planUntil" TIMESTAMP(3);

CREATE TABLE "public"."Payment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plan" "public"."Plan" NOT NULL,
    "months" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "operator" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "status" "public"."PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),
    "decidedById" TEXT,
    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Payment_operator_reference_key" ON "public"."Payment"("operator", "reference");
CREATE INDEX "Payment_status_createdAt_idx" ON "public"."Payment"("status", "createdAt");
CREATE INDEX "Payment_userId_idx" ON "public"."Payment"("userId");

ALTER TABLE "public"."Payment" ADD CONSTRAINT "Payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "public"."Payment" ADD CONSTRAINT "Payment_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
