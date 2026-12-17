import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Lets a human correct the auto-generated re-engagement remark before it
// gets pushed to HubSpot. Independent of push state — editing never touches
// notePushed/pushRequestedAt.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { remark } = (await req.json()) as { remark?: string };

  if (typeof remark !== "string") {
    return NextResponse.json({ error: "remark (string) required" }, { status: 400 });
  }

  try {
    const updated = await prisma.vendorReengagement.update({
      where: { id },
      data: { remark },
    });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }
}
