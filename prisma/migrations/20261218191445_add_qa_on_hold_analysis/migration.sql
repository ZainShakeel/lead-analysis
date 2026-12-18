-- AlterEnum
ALTER TYPE "ConversionSourceType" ADD VALUE 'QAOnHoldAnalysis';

-- CreateTable
CREATE TABLE "QAOnHoldAnalysis" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "employeeCount" TEXT,
    "painPoints" TEXT,
    "suggestedVendor" TEXT,
    "remark" TEXT NOT NULL,
    "statusChangeDate" TIMESTAMP(3) NOT NULL,
    "notePushed" BOOLEAN NOT NULL DEFAULT false,
    "pushRequestedAt" TIMESTAMP(3),
    "pushedAt" TIMESTAMP(3),
    "activityCheckedAt" TIMESTAMP(3),
    "hasActivitySincePush" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QAOnHoldAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "QAOnHoldAnalysis_leadId_key" ON "QAOnHoldAnalysis"("leadId");

-- AddForeignKey
ALTER TABLE "QAOnHoldAnalysis" ADD CONSTRAINT "QAOnHoldAnalysis_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
