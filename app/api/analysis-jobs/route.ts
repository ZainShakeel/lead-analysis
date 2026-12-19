import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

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
// category from that upload. A human operator picks up Queued jobs in the
// Claude Code session to run the real HubSpot/Apollo/GetLeads analysis —
// this route only enqueues the request.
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

  return NextResponse.json(job);
}
