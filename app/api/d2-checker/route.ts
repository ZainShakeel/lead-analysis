import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const DAY2_MS = 2 * 24 * 60 * 60 * 1000;

// POST /api/d2-checker — click "Check Status" for leads whose Day+2 wait
// has elapsed. Sets d2CheckRequestedAt, so the UI shows "Checking…". A
// human operator picks up requested leads in the Claude Code session for
// a live HubSpot lifecyclestage lookup (this deployed app has no live
// HubSpot API access), then calls PATCH below with the outcome.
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
    data: { d2CheckRequestedAt: new Date(), d2CheckCompletedAt: null },
  });

  return NextResponse.json({ queued: ready.length });
}

// PATCH /api/d2-checker — called by the human operator (Claude Code session)
// once the live HubSpot lookup for a requested lead comes back. This is the
// single resolution step — no separate "Analyze" action, because the
// vendor-fit verdict (preAnalysisVerdict) was already computed on Day 0:
//
// - convertedByCF: true  -> HubSpot shows Opportunity/Recon already. CF got
//   there first. Lead.stage -> ConvertedByCF. The pre-analysis is discarded,
//   it's moot now.
// - convertedByCF: false -> still genuinely Unapproved/SentToQA/QAOnHold.
//   Act directly on the lead's preAnalysisVerdict:
//     - "ReApproach": create the VendorReengagement row from the
//       pre-analysis note/vendor, Lead.stage -> ReEngagement.
//     - "NoSignal" (or never analyzed): just clear the check-requested
//       flag, lead stays in Base under its original category.
//
// Body: { leadId }
export async function PATCH(req: NextRequest) {
  const { leadId, convertedByCF } = await req.json();

  if (!leadId || typeof convertedByCF !== "boolean") {
    return NextResponse.json(
      { error: "leadId and convertedByCF (boolean) are required" },
      { status: 400 }
    );
  }

  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  if (convertedByCF) {
    const updated = await prisma.lead.update({
      where: { id: leadId },
      data: { stage: "ConvertedByCF", d2CheckRequestedAt: null, d2CheckCompletedAt: new Date() },
    });
    return NextResponse.json({ outcome: "ConvertedByCF", lead: updated });
  }

  if (lead.preAnalysisVerdict === "ReApproach") {
    const [, updatedLead] = await prisma.$transaction([
      prisma.vendorReengagement.create({
        data: {
          leadId: lead.id,
          originalVendorReason: `${lead.category} — see pre-analysis note`,
          suggestedVendor: lead.preAnalysisSuggestedVendor,
          remark: lead.preAnalysisNote ?? "Re-approach — see pre-analysis note.",
          statusChangeDate: lead.statusChangeDate ?? lead.firstSeenDate,
        },
      }),
      prisma.lead.update({
        where: { id: leadId },
        data: { stage: "ReEngagement", d2CheckRequestedAt: null, d2CheckCompletedAt: new Date() },
      }),
    ]);
    return NextResponse.json({ outcome: "MovedToReEngagement", lead: updatedLead });
  }

  const updated = await prisma.lead.update({
    where: { id: leadId },
    data: { d2CheckRequestedAt: null, d2CheckCompletedAt: new Date() },
  });
  return NextResponse.json({ outcome: "StayedInBase", lead: updated });
}
