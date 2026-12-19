-- CreateEnum
CREATE TYPE "ReengagementAnalysisResult" AS ENUM ('MovedToReEngagement', 'StayedInBase');

-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "reengagementAnalysisCompletedAt" TIMESTAMP(3),
ADD COLUMN     "reengagementAnalysisRequestedAt" TIMESTAMP(3),
ADD COLUMN     "reengagementAnalysisResult" "ReengagementAnalysisResult";
