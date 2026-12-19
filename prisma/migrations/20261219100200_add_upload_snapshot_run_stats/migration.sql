-- AlterTable
ALTER TABLE "UploadSnapshot" ADD COLUMN     "alternativeNumbersCount" INTEGER,
ADD COLUMN     "analyzedAt" TIMESTAMP(3),
ADD COLUMN     "categoryBreakdown" JSONB,
ADD COLUMN     "leadNurturingCount" INTEGER,
ADD COLUMN     "reEngagementCount" INTEGER,
ADD COLUMN     "targetLeadsCount" INTEGER;
