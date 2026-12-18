import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkContactActivitySince, HubSpotNotConfiguredError } from "@/lib/hubspotClient";

export const dynamic = "force-dynamic";

type SourceTab = "target-leads" | "alternative-numbers" | "re-engagement";

const MODEL_BY_TAB = {
  "target-leads": prisma.analysisResult,
  "alternative-numbers": prisma.alternateNumber,
  "re-engagement": prisma.vendorReengagement,
} as const;

// Runs a real, live HubSpot activity check for the given row IDs on the
// given tab. Each row must already have pushRequestedAt set (it was
// pushed) — rows missing that are skipped. Writes activityCheckedAt and
// hasActivitySincePush for every row actually checked.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const tab = body?.tab as SourceTab | undefined;
  const ids = body?.ids as string[] | undefined;

  if (!tab || !MODEL_BY_TAB[tab] || !Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "tab and ids are required" }, { status: 400 });
  }

  const model = MODEL_BY_TAB[tab];
  const rows = await (model as typeof prisma.analysisResult).findMany({
    where: { id: { in: ids } },
    include: { lead: true },
  });

  let checked = 0;
  let skippedNotPushed = 0;
  const errors: string[] = [];

  for (const row of rows) {
    if (!row.pushRequestedAt) {
      skippedNotPushed++;
      continue;
    }
    try {
      const activity = await checkContactActivitySince(row.lead.hubspotRecordId, row.pushRequestedAt);
      await (model as typeof prisma.analysisResult).update({
        where: { id: row.id },
        data: {
          activityCheckedAt: new Date(),
          hasActivitySincePush: activity.hasActivitySincePush,
        },
      });
      checked++;
    } catch (err) {
      if (err instanceof HubSpotNotConfiguredError) {
        return NextResponse.json({ error: err.message, checked, skippedNotPushed }, { status: 503 });
      }
      errors.push(`${row.lead.firstName ?? ""} ${row.lead.lastName ?? ""}: ${(err as Error).message}`);
    }
  }

  return NextResponse.json({ checked, skippedNotPushed, errors });
}
