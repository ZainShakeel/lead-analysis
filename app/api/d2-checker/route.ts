import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const DAY2_MS = 2 * 24 * 60 * 60 * 1000;

// POST /api/d2-checker — click "Check Status" for leads whose Day+2 wait
// has elapsed. Sets d2CheckRequestedAt, so the UI shows "Checking…". A
// human operator picks up requested leads in the Claude Code session for
// a live HubSpot lifecyclestage lookup (this deployed app has no live
// HubSpot API access), then either moves the lead to "ConvertedByCF"
// (CF team already converted it — excluded) or clears d2CheckRequestedAt
// and runs vendor-reengagement analysis on leads still genuinely
// eligible, moving qualifying ones to "ReEngagement".
// Body: { leadId } or { leadIds: string[] } for a bulk "Check all ready" action.
export async function POST(req: NextRequest) {
  const body = await req.json();
  const leadIds: string[] = body.leadIds ?? (body.leadId ? [body.leadId] : []);

  if (leadIds.length === 0) {
    return NextResponse.json({ error: "leadId or leadIds is required" }, { status: 400 });
  }

  const leads = await prisma.lead.findMany({
    where: {
      id: { in: leadIds },
      stage: "Base",
      category: { in: ["Unapproved", "SentToQA", "QAOnHold"] },
      d2CheckRequestedAt: null,
    },
    select: { id: true, statusChangeDate: true },
  });

  // A lead with no statusChangeDate (legacy data predating the upload
  // pipeline) has no countdown to wait out, so it's treated as ready too —
  // matches the UI's "Unknown wait — check manually" + enabled button.
  const now = Date.now();
  const ready = leads.filter(
    (l) => !l.statusChangeDate || now - l.statusChangeDate.getTime() >= DAY2_MS
  );

  if (ready.length === 0) {
    return NextResponse.json({ queued: 0, message: "No leads are past their Day+2 wait yet." });
  }

  await prisma.lead.updateMany({
    where: { id: { in: ready.map((l) => l.id) } },
    data: { d2CheckRequestedAt: new Date() },
  });

  return NextResponse.json({ queued: ready.length });
}
