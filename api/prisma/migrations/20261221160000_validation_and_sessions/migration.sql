-- Écarts entre le schéma et les migrations précédentes
ALTER TYPE "public"."ContentStatus" ADD VALUE IF NOT EXISTS 'FAILED';

ALTER TABLE "public"."Brand" ADD COLUMN IF NOT EXISTS "description" TEXT;

CREATE TABLE "public"."RevokedToken" (
    "id" TEXT NOT NULL,
    "jti" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RevokedToken_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "RevokedToken_jti_key" ON "public"."RevokedToken"("jti");
CREATE INDEX "RevokedToken_jti_idx" ON "public"."RevokedToken"("jti");
CREATE INDEX "RevokedToken_userId_idx" ON "public"."RevokedToken"("userId");
CREATE INDEX "RevokedToken_expiresAt_idx" ON "public"."RevokedToken"("expiresAt");
ALTER TABLE "public"."RevokedToken" ADD CONSTRAINT "RevokedToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Sessions et liens reçus par e-mail
ALTER TABLE "public"."User" ADD COLUMN "passwordChangedAt" TIMESTAMP(3);
ALTER TABLE "public"."VerificationToken" ADD COLUMN "purpose" TEXT NOT NULL DEFAULT 'verify';

-- Circuit de validation
ALTER TABLE "public"."Content" ADD COLUMN "createdById" TEXT;
CREATE INDEX "Content_brandId_scheduledAt_idx" ON "public"."Content"("brandId", "scheduledAt");

CREATE TABLE "public"."ContentEvent" (
    "id" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "actorId" TEXT,
    "actorName" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ContentEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ContentEvent_contentId_createdAt_idx" ON "public"."ContentEvent"("contentId", "createdAt");
ALTER TABLE "public"."ContentEvent" ADD CONSTRAINT "ContentEvent_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "public"."Content"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "public"."ReviewLink" (
    "id" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "decision" TEXT,
    "decidedBy" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReviewLink_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ReviewLink_tokenHash_key" ON "public"."ReviewLink"("tokenHash");
CREATE INDEX "ReviewLink_contentId_idx" ON "public"."ReviewLink"("contentId");
ALTER TABLE "public"."ReviewLink" ADD CONSTRAINT "ReviewLink_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "public"."Content"("id") ON DELETE CASCADE ON UPDATE CASCADE;
