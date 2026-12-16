import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ConversionSourceType } from "@prisma/client";

export const dynamic = "force-dynamic";

// Internal ingestion endpoint for a future HubSpot-polling job (not built
// yet) that detects when a flagged lead's Lifecycle Stage reaches
// Opportunity+ and records it here.
export async function POST(req: Request) {
  const body = await req.json();
  const { leadId, sourceType, convertedAt, lifecycleStageAtConversion } = body as {
    leadId?: string;
    sourceType?: ConversionSourceType;
    convertedAt?: string;
    lifecycleStageAtConversion?: string;
  };

  if (!leadId || !sourceType || !convertedAt) {
    return NextResponse.json(
      { error: "leadId, sourceType, and convertedAt are required" },
      { status: 400 }
    );
  }

  try {
    const conversion = await prisma.conversion.create({
      data: {
        leadId,
        sourceType,
        convertedAt: new Date(convertedAt),
        lifecycleStageAtConversion,
      },
    });
    return NextResponse.json(conversion);
  } catch {
    return NextResponse.json({ error: "Failed to create conversion record" }, { status: 400 });
  }
}
