/*
  Warnings:

  - You are about to drop the column `alternativeNumbersCount` on the `UploadSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `analyzedAt` on the `UploadSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `leadNurturingCount` on the `UploadSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `reEngagementCount` on the `UploadSnapshot` table. All the data in the column will be lost.
  - You are about to drop the column `targetLeadsCount` on the `UploadSnapshot` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "AnalysisJobStatus" AS ENUM ('Queued', 'Running', 'Done');

-- AlterTable
ALTER TABLE "UploadSnapshot" DROP COLUMN "alternativeNumbersCount",
DROP COLUMN "analyzedAt",
DROP COLUMN "leadNurturingCount",
DROP COLUMN "reEngagementCount",
DROP COLUMN "targetLeadsCount";

-- CreateTable
CREATE TABLE "AnalysisJob" (
    "id" TEXT NOT NULL,
    "uploadSnapshotId" TEXT NOT NULL,
    "category" "LeadCategory" NOT NULL,
    "status" "AnalysisJobStatus" NOT NULL DEFAULT 'Queued',
    "leadCount" INTEGER NOT NULL,
    "targetLeadsCount" INTEGER,
    "alternativeNumbersCount" INTEGER,
    "reEngagementCount" INTEGER,
    "leadNurturingCount" INTEGER,
    "convertedByCFCount" INTEGER,
    "remainingValidCount" INTEGER,
    "queuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "AnalysisJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AnalysisJob_uploadSnapshotId_category_key" ON "AnalysisJob"("uploadSnapshotId", "category");

-- AddForeignKey
ALTER TABLE "AnalysisJob" ADD CONSTRAINT "AnalysisJob_uploadSnapshotId_fkey" FOREIGN KEY ("uploadSnapshotId") REFERENCES "UploadSnapshot"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
