-- CreateEnum
CREATE TYPE "ConversionSourceType" AS ENUM ('TargetLead', 'AlternateNumber', 'VendorReengagement');

-- AlterTable
ALTER TABLE "AlternateNumber" ADD COLUMN     "notePushed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pushRequestedAt" TIMESTAMP(3),
ADD COLUMN     "pushedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "AnalysisResult" ADD COLUMN     "notePushed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pushRequestedAt" TIMESTAMP(3),
ADD COLUMN     "pushedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "VendorReengagement" ADD COLUMN     "notePushed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pushRequestedAt" TIMESTAMP(3),
ADD COLUMN     "pushedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "Conversion" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "sourceType" "ConversionSourceType" NOT NULL,
    "convertedAt" TIMESTAMP(3) NOT NULL,
    "lifecycleStageAtConversion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Conversion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Conversion_leadId_idx" ON "Conversion"("leadId");

-- AddForeignKey
ALTER TABLE "Conversion" ADD CONSTRAINT "Conversion_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
