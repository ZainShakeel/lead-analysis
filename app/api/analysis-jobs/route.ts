import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runAnalysisJob } from "@/lib/analysis/runAnalysisJob";

export const dynamic = "force-dynamic";
// Transcript analysis across a whole category's worth of leads can run
// past the default serverless timeout — this route needs the longer one.
export const maxDuration = 300;

// GET /api/analysis-jobs?uploadSnapshotId=xxx — list the per-category
// analysis jobs for one upload (or the latest upload if omitted), so the
// upload page can show each category's Analyze button / queued / result state.
export async function GET(req: NextRequest) {
  const uploadSnapshotId = req.nextUrl.searchParams.get("uploadSnapshotId");

  const snapshot = uploadSnapshotId
    ? await prisma.uploadSnapshot.findUnique({ where: { id: uploadSnapshotId } })
    : await prisma.uploadSnapshot.findFirst({ orderBy: { uploadDate: "desc" } });

  if (!snapshot) {
    return NextResponse.json({ snapshot: null, jobs: [] });
  }

  const jobs = await prisma.analysisJob.findMany({
    where: { uploadSnapshotId: snapshot.id },
  });

  return NextResponse.json({ snapshot, jobs });
}

// POST /api/analysis-jobs — click "Analyze" for one category of one upload.
// Body: { uploadSnapshotId, category }
// Creates a Queued AnalysisJob row (or returns the existing one for that
// category, idempotent) with leadCount = how many new leads in that
// category from that upload.
//
// When HUBSPOT_PRIVATE_APP_TOKEN and ANTHROPIC_API_KEY are both
// configured, the job runs immediately (transcript analysis via Claude)
// and comes back Done. Otherwise it's left Queued for a human operator to
// pick up in a Claude Code session and run the real analysis manually —
// this route still only enqueues the request in that case.
export async function POST(req: NextRequest) {
  const { uploadSnapshotId, category } = await req.json();

  if (!uploadSnapshotId || !category) {
    return NextResponse.json({ error: "uploadSnapshotId and category are required" }, { status: 400 });
  }

  const existing = await prisma.analysisJob.findUnique({
    where: { uploadSnapshotId_category: { uploadSnapshotId, category } },
  });
  if (existing) {
    return NextResponse.json(existing);
  }

  const leadCount = await prisma.lead.count({
    where: { uploadSnapshotId, category, stage: "Base" },
  });

  const job = await prisma.analysisJob.create({
    data: { uploadSnapshotId, category, leadCount },
  });

  if (process.env.HUBSPOT_PRIVATE_APP_TOKEN && process.env.ANTHROPIC_API_KEY) {
    await runAnalysisJob(job);
    const finished = await prisma.analysisJob.findUnique({ where: { id: job.id } });
    return NextResponse.json(finished);
  }

  return NextResponse.json(job);
}
