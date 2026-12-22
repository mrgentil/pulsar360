-- Type de compte choisi à l'inscription
CREATE TYPE "public"."AccountType" AS ENUM ('AGENCY', 'BRAND', 'CREATOR', 'FREELANCE', 'MEMBER');

ALTER TABLE "public"."User" ADD COLUMN "accountType" "public"."AccountType",
ADD COLUMN "organization" TEXT;
