import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Lets a human correct the auto-generated research remark before it gets
// pushed to HubSpot. Independent of push state — editing never touches
// notePushed/pushRequestedAt.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { researchRemark } = (await req.json()) as { researchRemark?: string };

  if (typeof researchRemark !== "string") {
    return NextResponse.json({ error: "researchRemark (string) required" }, { status: 400 });
  }

  try {
    const updated = await prisma.alternateNumber.update({
      where: { id },
      data: { researchRemark },
    });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }
}
