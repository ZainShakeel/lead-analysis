import { NextRequest, NextResponse } from "next/server";
import { ingestUpload } from "@/lib/ingest";

export const dynamic = "force-dynamic";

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
    return NextResponse.json(
      { error: "Failed to process upload. Check DATABASE_URL is configured." },
      { status: 500 }
    );
  }
}
