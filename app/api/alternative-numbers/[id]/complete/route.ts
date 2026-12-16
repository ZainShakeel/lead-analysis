import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Called by the Chrome-automation operator (not this web app) once the
// HubSpot note + phone field update have actually been done for this row.
export async function PATCH(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  try {
    const updated = await prisma.alternateNumber.update({
      where: { id },
      data: { notePushed: true, pushedAt: new Date() },
    });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Record not found" }, { status: 404 });
  }
}
