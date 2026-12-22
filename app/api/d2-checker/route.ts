import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getContactStatus, isConvertedStage, HubSpotNotConfiguredError } from "@/lib/hubspotClient";
import type { Lead } from "@prisma/client";

export const dynamic = "force-dynamic";

const DAY2_MS = 2 * 24 * 60 * 60 * 1000;

/**
 * Resolves a single Day+2-ready lead: CF-converted -> ConvertedByCF
 * (pre-analysis discarded, moot). Otherwise acts on preAnalysisVerdict —
 * only "ReApproach" creates the VendorReengagement row and moves the lead
 * to ReEngagement, since that tab must only ever hold genuine re-approach
 * candidates. "NoSignal" (or never analyzed) moves the lead to Resolved —
 * checked, nothing further to do — rather than leaving it invisible in
 * Base with no tab to find it in. Shared by the live auto-check path
 * (POST, when HubSpot is configured) and the manual operator PATCH (when
 * it isn't).
 */
async function resolveLead(lead: Lead, convertedByCF: boolean) {
  if (convertedByCF) {
    return prisma.lead.update({
      where: { id: lead.id },
      data: { stage: "ConvertedByCF", d2CheckRequestedAt: null, d2CheckCompletedAt: new Date() },
    });
  }

  if (lead.preAnalysisVerdict === "ReApproach") {
    const [, updatedLead] = await prisma.$transaction([
      prisma.vendorReengagement.create({
        data: {
          leadId: lead.id,
          originalVendorReason:
            lead.preAnalysisOriginalVendorReason ?? `${lead.category} — see pre-analysis note`,
          suggestedVendor: lead.preAnalysisSuggestedVendor,
          employeeCount: lead.preAnalysisEmployeeCount,
          painPoints: lead.preAnalysisPainPoints,
          remark: lead.preAnalysisNote ?? "Re-approach — see pre-analysis note.",
          statusChangeDate: lead.statusChangeDate ?? lead.firstSeenDate,
        },
      }),
      prisma.lead.update({
        where: { id: lead.id },
        data: { stage: "ReEngagement", d2CheckRequestedAt: null, d2CheckCompletedAt: new Date() },
      }),
    ]);
    return updatedLead;
  }

  return prisma.lead.update({
    where: { id: lead.id },
    data: { stage: "Resolved", d2CheckRequestedAt: null, d2CheckCompletedAt: new Date() },
  });
}

// POST /api/d2-checker — click "Check Status" for leads whose Day+2 wait
// has elapsed.
//
// When HUBSPOT_PRIVATE_APP_TOKEN is configured, this resolves each ready
// lead immediately with a live HubSpot lookup — no manual step needed.
// When it isn't, falls back to the original behavior: sets
// d2CheckRequestedAt (UI shows "Checking…") for a human operator to pick
// up in a Claude Code session and resolve via PATCH below.
//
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

  if (!process.env.HUBSPOT_PRIVATE_APP_TOKEN) {
    await prisma.lead.updateMany({
      where: { id: { in: ready.map((l) => l.id) } },
      data: { d2CheckRequestedAt: new Date(), d2CheckCompletedAt: null },
    });
    return NextResponse.json({ queued: ready.length, resolved: 0 });
  }

  let resolved = 0;
  const outcomes: Record<string, string> = {};
  for (const lead of ready) {
    try {
      const status = await getContactStatus(lead.hubspotRecordId);
      const updated = await resolveLead(lead, isConvertedStage(status));
      outcomes[lead.id] = updated.stage;
      resolved++;
    } catch (err) {
      if (err instanceof HubSpotNotConfiguredError) {
        // Token got unset mid-loop (unlikely) — queue the rest for manual resolution.
        await prisma.lead.update({
          where: { id: lead.id },
          data: { d2CheckRequestedAt: new Date(), d2CheckCompletedAt: null },
        });
      } else {
        throw err;
      }
    }
  }

  return NextResponse.json({ queued: 0, resolved, outcomes });
}

// PATCH /api/d2-checker — manual fallback for when HubSpot isn't
// configured yet: called by the human operator (Claude Code session) once
// the live HubSpot lookup for a requested lead comes back.
// Body: { leadId, convertedByCF }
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

  const updated = await resolveLead(lead, convertedByCF);
  const outcome = convertedByCF
    ? "ConvertedByCF"
    : lead.preAnalysisVerdict === "ReApproach"
      ? "MovedToReEngagement"
      : "StayedInBase";

  return NextResponse.json({ outcome, lead: updated });
}
