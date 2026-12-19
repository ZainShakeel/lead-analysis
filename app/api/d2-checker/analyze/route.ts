import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// POST /api/d2-checker/analyze — click "Analyze" for a lead whose D+2 check
// came back "StillLeadStatus" (confirmed not converted by CF, still
// genuinely Unapproved/SentToQA/QAOnHold). Sets
// reengagementAnalysisRequestedAt so the UI shows "Analyzing…". A human
// operator picks up requested leads in the Claude Code session to read the
// HubSpot call/note transcripts and judge vendor-fit — this route only
// enqueues the request. The operator then either moves the lead to
// ReEngagement (self-explanatory via Lead.stage) and records
// reengagementAnalysisResult = MovedToReEngagement, or records
// StayedInBase if the lead was analyzed but found not eligible.
// Body: { leadId } or { leadIds: string[] }
export async function POST(req: NextRequest) {
  const body = await req.json();
  const leadIds: string[] = body.leadIds ?? (body.leadId ? [body.leadId] : []);

  if (leadIds.length === 0) {
    return NextResponse.json({ error: "leadId or leadIds is required" }, { status: 400 });
  }

  const result = await prisma.lead.updateMany({
    where: {
      id: { in: leadIds },
      stage: "Base",
      d2CheckResult: "StillLeadStatus",
      reengagementAnalysisRequestedAt: null,
    },
    data: {
      reengagementAnalysisRequestedAt: new Date(),
      reengagementAnalysisResult: null,
      reengagementAnalysisCompletedAt: null,
    },
  });

  return NextResponse.json({ queued: result.count });
}

// PATCH /api/d2-checker/analyze — called by the human operator once the
// vendor-fit analysis for a requested lead is done. Body:
// { leadId, result: "MovedToReEngagement" | "StayedInBase" }
// For MovedToReEngagement the operator has already moved Lead.stage to
// ReEngagement (and created the VendorReengagement row) separately — this
// call just records the outcome on the lead for the D+2 Checker table.
export async function PATCH(req: NextRequest) {
  const { leadId, result } = await req.json();

  if (!leadId || (result !== "MovedToReEngagement" && result !== "StayedInBase")) {
    return NextResponse.json(
      { error: "leadId and result ('MovedToReEngagement' | 'StayedInBase') are required" },
      { status: 400 }
    );
  }

  const updated = await prisma.lead.update({
    where: { id: leadId },
    data: {
      reengagementAnalysisRequestedAt: null,
      reengagementAnalysisResult: result,
      reengagementAnalysisCompletedAt: new Date(),
    },
  });

  return NextResponse.json(updated);
}
