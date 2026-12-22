-- Identité : logo d'agence, présentation et réseaux
ALTER TABLE "public"."User" ADD COLUMN "organizationLogoUrl" TEXT,
ADD COLUMN "bio" TEXT,
ADD COLUMN "socials" JSONB;
