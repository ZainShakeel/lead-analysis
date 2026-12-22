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
//
// For a ReApproach verdict, originalVendorReason/employeeCount/painPoints
// should be filled from the same HubSpot read as the note itself — they
// carry straight into the VendorReengagement row on transfer, so a thin
// placeholder here (no real evidence) becomes a thin, unconvincing note
// in Re-Engagement later. Only `note` is required; the others are
// optional but should be filled whenever that evidence is available.
// Body: { leadId, verdict: "ReApproach" | "NoSignal", note?, suggestedVendor?,
//         originalVendorReason?, employeeCount?, painPoints? }
export async function PATCH(req: NextRequest) {
  const { leadId, verdict, note, suggestedVendor, originalVendorReason, employeeCount, painPoints } =
    await req.json();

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
      preAnalysisOriginalVendorReason: originalVendorReason ?? null,
      preAnalysisEmployeeCount: employeeCount ?? null,
      preAnalysisPainPoints: painPoints ?? null,
      preAnalysisCompletedAt: new Date(),
    },
  });

  return NextResponse.json(updated);
}
