-- CreateEnum
CREATE TYPE "LeadCategory" AS ENUM ('NI', 'NQL', 'Unresponsive', 'SentToQA', 'QAOnHold', 'Unapproved');

-- CreateEnum
CREATE TYPE "LeadStage" AS ENUM ('Base', 'TargetLeads', 'AlternativeNumbers', 'ReEngagement', 'Resolved');

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "hubspotRecordId" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "category" "LeadCategory" NOT NULL,
    "recentLeadSource" TEXT,
    "leadDate" TIMESTAMP(3),
    "contactOwner" TEXT,
    "notesForLeadHealth" TEXT,
    "sdrQaNotes" TEXT,
    "hubspotUrl" TEXT NOT NULL,
    "stage" "LeadStage" NOT NULL DEFAULT 'Base',
    "statusChangeDate" TIMESTAMP(3),
    "firstSeenDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uploadSnapshotId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UploadSnapshot" (
    "id" TEXT NOT NULL,
    "uploadDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rawRowCount" INTEGER NOT NULL,
    "newLeadCount" INTEGER NOT NULL,
    "fileName" TEXT,

    CONSTRAINT "UploadSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnalysisResult" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "verdict" TEXT NOT NULL,
    "evidence" TEXT NOT NULL,
    "remark" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnalysisResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlternateNumber" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "originalNumber" TEXT,
    "alternateNumber" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "verificationStatus" TEXT NOT NULL,
    "researchRemark" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AlternateNumber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VendorReengagement" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "originalVendorReason" TEXT NOT NULL,
    "suggestedVendor" TEXT,
    "employeeCount" TEXT,
    "painPoints" TEXT,
    "remark" TEXT NOT NULL,
    "statusChangeDate" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VendorReengagement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Lead_hubspotRecordId_key" ON "Lead"("hubspotRecordId");

-- CreateIndex
CREATE INDEX "Lead_category_idx" ON "Lead"("category");

-- CreateIndex
CREATE INDEX "Lead_stage_idx" ON "Lead"("stage");

-- CreateIndex
CREATE UNIQUE INDEX "AnalysisResult_leadId_key" ON "AnalysisResult"("leadId");

-- CreateIndex
CREATE UNIQUE INDEX "AlternateNumber_leadId_key" ON "AlternateNumber"("leadId");

-- CreateIndex
CREATE UNIQUE INDEX "VendorReengagement_leadId_key" ON "VendorReengagement"("leadId");

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_uploadSnapshotId_fkey" FOREIGN KEY ("uploadSnapshotId") REFERENCES "UploadSnapshot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnalysisResult" ADD CONSTRAINT "AnalysisResult_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlternateNumber" ADD CONSTRAINT "AlternateNumber_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VendorReengagement" ADD CONSTRAINT "VendorReengagement_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
