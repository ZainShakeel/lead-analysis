import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

// Exports the Target Leads tab as .xlsx, honoring the same "pushed" filter
// the page uses (?pushed=all|yes|no) and with no row limit — unlike the page
// itself, which paginates 20 at a time, export always returns every matching row.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pushed = searchParams.get("pushed");
  const pushedFilter: "all" | "yes" | "no" =
    pushed === "yes" || pushed === "no" ? pushed : "all";

  const where: Prisma.AnalysisResultWhereInput =
    pushedFilter === "all" ? {} : { notePushed: pushedFilter === "yes" };

  const results = await prisma.analysisResult.findMany({
    where,
    include: { lead: true },
    orderBy: { createdAt: "desc" },
  });

  const rows = results.map((r) => ({
    Name: `${r.lead.firstName ?? ""} ${r.lead.lastName ?? ""}`.trim(),
    "Original Status": r.lead.category,
    Verdict: r.verdict,
    Evidence: r.evidence,
    "Re-approach Remark": r.remark,
    "Note Pushed": r.notePushed ? "Yes" : "No",
    "HubSpot Link": r.lead.hubspotUrl,
  }));

  const sheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Target Leads");
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="target-leads-${pushedFilter}.xlsx"`,
    },
  });
}
