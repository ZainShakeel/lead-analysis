-- CreateEnum
CREATE TYPE "D2CheckResult" AS ENUM ('StillLeadStatus');

-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "d2CheckCompletedAt" TIMESTAMP(3),
ADD COLUMN     "d2CheckResult" "D2CheckResult";
