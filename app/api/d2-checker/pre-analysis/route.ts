import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// PATCH /api/d2-checker/pre-analysis — called by the human operator (Claude
// Code session) on Day 0, as soon as a lead lands in Unapproved/SentToQA/
// QAOnHold. Not exposed as a button anywhere in the UI — this is how the
// operator records the vendor-fit verdict (HubSpot status-change notes +
// call transcripts + the vendor checklist, compared) ahead of the Day+2
// wait, so the D+2 Checker's "Check Status" click can act on it directly
// instead of needing a second "Analyze" step after the wait.
// Body: { leadId, verdict: "ReApproach" | "NoSignal", note?, suggestedVendor? }
export async function PATCH(req: NextRequest) {
  const { leadId, verdict, note, suggestedVendor } = await req.json();

  if (!leadId || (verdict !== "ReApproach" && verdict !== "NoSignal")) {
    return NextResponse.json(
      { error: "leadId and verdict ('ReApproach' | 'NoSignal') are required" },
      { status: 400 }
    );
  }
  if (verdict === "ReApproach" && !note) {
    return NextResponse.json({ error: "note is required for a ReApproach verdict" }, { status: 400 });
  }

  const updated = await prisma.lead.update({
    where: { id: leadId },
    data: {
      preAnalysisVerdict: verdict,
      preAnalysisNote: note ?? null,
      preAnalysisSuggestedVendor: suggestedVendor ?? null,
      preAnalysisCompletedAt: new Date(),
    },
  });

  return NextResponse.json(updated);
}
