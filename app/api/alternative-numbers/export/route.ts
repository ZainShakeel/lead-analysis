import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";
import type { Prisma } from "@prisma/client";
import { SOURCE_LABEL_TO_DB_VALUE, type SourceOption } from "@/lib/sourceLabels";
import { buildLeadSearchWhere } from "@/lib/leadQuery";

export const dynamic = "force-dynamic";

// Exports the Alternative Numbers tab as .xlsx, honoring the same filters
// the page uses (?pushed=all|yes|no, ?team=, ?category=, ?q=), with no row limit.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pushed = searchParams.get("pushed");
  const team = searchParams.get("team");
  const category = searchParams.get("category");
  const q = searchParams.get("q") ?? undefined;
  const pushedFilter: "all" | "yes" | "no" =
    pushed === "yes" || pushed === "no" ? pushed : "all";

  // Same core filter as the Alternative Numbers page: a lead whose research
  // concluded "no number found"/DNC has moved to LeadNurturing and must not
  // be exported here, so the export always matches what the tab shows.
  const leadWhere: Prisma.LeadWhereInput = { stage: { not: "LeadNurturing" }, ...buildLeadSearchWhere(q) };
  if (team) {
    leadWhere.recentLeadSource = SOURCE_LABEL_TO_DB_VALUE[team as SourceOption] ?? team;
  }
  if (category) {
    leadWhere.vendorCategory = { contains: category, mode: "insensitive" };
  }

  const where: Prisma.AlternateNumberWhereInput = {
    ...(pushedFilter === "all" ? {} : { notePushed: pushedFilter === "yes" }),
    lead: leadWhere,
  };

  const results = await prisma.alternateNumber.findMany({
    where,
    include: { lead: true },
    orderBy: { createdAt: "desc" },
  });

  const rows = results.map((r) => ({
    Name: `${r.lead.firstName ?? ""} ${r.lead.lastName ?? ""}`.trim(),
    "Original Number": r.originalNumber ?? "",
    "Alternate Number": r.alternateNumber,
    Source: r.source,
    "Verification Status": r.verificationStatus,
    "Research Remark": r.researchRemark,
    "Note Pushed": r.notePushed ? "Yes" : "No",
    "HubSpot Link": r.lead.hubspotUrl,
  }));

  const sheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Alternative Numbers");
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="alternative-numbers-${pushedFilter}.xlsx"`,
    },
  });
}
