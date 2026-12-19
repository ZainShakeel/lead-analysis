/*
  Warnings:

  - You are about to drop the column `d2CheckResult` on the `Lead` table. All the data in the column will be lost.
  - You are about to drop the column `reengagementAnalysisCompletedAt` on the `Lead` table. All the data in the column will be lost.
  - You are about to drop the column `reengagementAnalysisRequestedAt` on the `Lead` table. All the data in the column will be lost.
  - You are about to drop the column `reengagementAnalysisResult` on the `Lead` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "PreAnalysisVerdict" AS ENUM ('ReApproach', 'NoSignal');

-- AlterTable
ALTER TABLE "Lead" DROP COLUMN "d2CheckResult",
DROP COLUMN "reengagementAnalysisCompletedAt",
DROP COLUMN "reengagementAnalysisRequestedAt",
DROP COLUMN "reengagementAnalysisResult",
ADD COLUMN     "preAnalysisCompletedAt" TIMESTAMP(3),
ADD COLUMN     "preAnalysisNote" TEXT,
ADD COLUMN     "preAnalysisSuggestedVendor" TEXT,
ADD COLUMN     "preAnalysisVerdict" "PreAnalysisVerdict";

-- DropEnum
DROP TYPE "D2CheckResult";

-- DropEnum
DROP TYPE "ReengagementAnalysisResult";
