import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Queues a Re-Engagement Opportunities row for push — does NOT write to
// HubSpot. A Chrome-automation operator processes the queue later and calls
// the /complete route once the note is actually posted in HubSpot.
export async function PATCH(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  try {
    const updated = await prisma.vendorReengagement.update({
      where: { id },
      data: { pushRequestedAt: new Date() },
    });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }
}
