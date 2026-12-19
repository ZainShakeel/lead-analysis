import { NextRequest, NextResponse } from "next/server";
import { ingestUpload } from "@/lib/ingest";

export const dynamic = "force-dynamic";
// Large HubSpot exports (thousands of rows) need more than the 10s default.
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    const result = await ingestUpload(buffer, file.name);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Upload ingest failed:", err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: `Failed to process upload: ${message}` },
      { status: 500 }
    );
  }
}
