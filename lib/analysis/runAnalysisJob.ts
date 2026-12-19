import { prisma } from "@/lib/prisma";
import { analyzeLead, AnalysisNotConfiguredError } from "@/lib/analysis/analyzeLead";
import type { AnalysisJob } from "@prisma/client";

/**
 * Runs the real transcript-based analysis for every Base-stage lead in an
 * AnalysisJob's category/upload — only meaningful for NI/NQL (the
 * categories that feed the Target Leads tab via AnalysisResult). Other
 * categories (Unresponsive, Unapproved/SentToQA/QAOnHold) are handled by
 * their own dedicated pipelines (ingest.ts's auto-research, and Day-0
 * pre-analysis) and don't need this job runner.
 *
 * Marks the job Done regardless of per-lead outcome — leads where
 * analyzeLead throws AnalysisNotConfiguredError are simply left
 * unanalyzed (no AnalysisResult row) for a later manual pass, same as
 * today. Only genuinely unexpected errors propagate.
 */
export async function runAnalysisJob(job: AnalysisJob): Promise<void> {
  if (job.category !== "NI" && job.category !== "NQL") {
    await prisma.analysisJob.update({
      where: { id: job.id },
      data: { status: "Done", startedAt: new Date(), finishedAt: new Date() },
    });
    return;
  }

  await prisma.analysisJob.update({
    where: { id: job.id },
    data: { status: "Running", startedAt: new Date() },
  });

  const leads = await prisma.lead.findMany({
    where: { uploadSnapshotId: job.uploadSnapshotId, category: job.category, stage: "Base" },
  });

  let targetLeadsCount = 0;

  for (const lead of leads) {
    let result;
    try {
      result = await analyzeLead(lead);
    } catch (err) {
      if (err instanceof AnalysisNotConfiguredError) continue;
      throw err;
    }

    if (result.verdict === "Invalid") {
      await prisma.analysisResult.upsert({
        where: { leadId: lead.id },
        create: {
          leadId: lead.id,
          verdict: result.verdict,
          evidence: result.evidence,
          remark: result.remark,
        },
        update: {
          verdict: result.verdict,
          evidence: result.evidence,
          remark: result.remark,
        },
      });
      targetLeadsCount++;
    }
  }

  await prisma.analysisJob.update({
    where: { id: job.id },
    data: { status: "Done", finishedAt: new Date(), targetLeadsCount },
  });
}
