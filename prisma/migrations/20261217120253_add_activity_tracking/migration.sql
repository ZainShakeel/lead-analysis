-- AlterTable
ALTER TABLE "AlternateNumber" ADD COLUMN     "activityCheckedAt" TIMESTAMP(3),
ADD COLUMN     "hasActivitySincePush" BOOLEAN;

-- AlterTable
ALTER TABLE "AnalysisResult" ADD COLUMN     "activityCheckedAt" TIMESTAMP(3),
ADD COLUMN     "hasActivitySincePush" BOOLEAN;

-- AlterTable
ALTER TABLE "VendorReengagement" ADD COLUMN     "activityCheckedAt" TIMESTAMP(3),
ADD COLUMN     "hasActivitySincePush" BOOLEAN;
