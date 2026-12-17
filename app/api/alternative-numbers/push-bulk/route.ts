import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Bulk version of the per-row /[id]/push route — queues many Alternative
// Numbers rows for push in one request. Still does NOT write to HubSpot.
export async function POST(req: Request) {
  const { ids } = (await req.json()) as { ids?: string[] };

  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ error: "ids array required" }, { status: 400 });
  }

  const result = await prisma.alternateNumber.updateMany({
    where: { id: { in: ids }, notePushed: false },
    data: { pushRequestedAt: new Date() },
  });

  return NextResponse.json({ updated: result.count });
}
