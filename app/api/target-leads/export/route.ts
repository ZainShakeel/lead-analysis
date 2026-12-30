import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";
import type { Prisma } from "@prisma/client";
import { SOURCE_LABEL_TO_DB_VALUE, type SourceOption } from "@/lib/sourceLabels";
import { buildLeadSearchWhere } from "@/lib/leadQuery";

export const dynamic = "force-dynamic";

// Exports the Target Leads tab as .xlsx, honoring the same filters the page
// uses (?pushed=all|yes|no, ?team=, ?category=, ?from=, ?to=) and with no
// row limit — unlike the page itself, which paginates 20 at a time, export
// always returns every matching row.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pushed = searchParams.get("pushed");
  const team = searchParams.get("team");
  const category = searchParams.get("category");
  const leadCategory = searchParams.get("leadCategory");
  const q = searchParams.get("q") ?? undefined;
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;
  const pushedFilter: "all" | "yes" | "no" =
    pushed === "yes" || pushed === "no" ? pushed : "all";

  const leadWhere: Prisma.LeadWhereInput = { ...buildLeadSearchWhere(q) };
  if (team) {
    leadWhere.recentLeadSource = SOURCE_LABEL_TO_DB_VALUE[team as SourceOption] ?? team;
  }
  if (category) {
    leadWhere.vendorCategory = { contains: category, mode: "insensitive" };
  }
  if (leadCategory === "NI" || leadCategory === "NQL") {
    leadWhere.category = leadCategory;
  }

  // Matches the page's pushedClause exactly: "Pushed" means the Push button
  // was clicked (pushRequestedAt set) even before the Chrome-extension
  // operator has written the note and flipped notePushed — if this export
  // only checked notePushed, a lead the page shows as "Pushed" could be
  // missing from a "Pushed" export (and wrongly included in "Not Pushed").
  const pushedClause: Prisma.AnalysisResultWhereInput =
    pushedFilter === "yes"
      ? { OR: [{ notePushed: true }, { pushRequestedAt: { not: null } }] }
      : pushedFilter === "no"
        ? { notePushed: false, pushRequestedAt: null }
        : {};

  const createdAtClause: Prisma.AnalysisResultWhereInput["createdAt"] =
    from || to
      ? {
          ...(from ? { gte: new Date(from) } : {}),
          ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
        }
      : undefined;

  const where: Prisma.AnalysisResultWhereInput = {
    verdict: "Invalid",
    ...pushedClause,
    ...(createdAtClause ? { createdAt: createdAtClause } : {}),
    lead: { ...leadWhere, stage: "TargetLeads" },
  };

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
