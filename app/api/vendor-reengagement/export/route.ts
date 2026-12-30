import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";
import type { Prisma } from "@prisma/client";
import { SOURCE_LABEL_TO_DB_VALUE, type SourceOption } from "@/lib/sourceLabels";
import { buildLeadSearchWhere } from "@/lib/leadQuery";

export const dynamic = "force-dynamic";

// Exports the Re-Engagement Opportunities tab as .xlsx, honoring the same
// filters the page uses (?pushed=all|yes|no, ?team=, ?category=, ?q=,
// ?from=, ?to=), with no row limit.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pushed = searchParams.get("pushed");
  const team = searchParams.get("team");
  const category = searchParams.get("category");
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

  // Matches the page's pushedClause exactly — see target-leads/export for
  // why checking only notePushed under-/over-counts "Pushed"/"Not Pushed".
  const pushedClause: Prisma.VendorReengagementWhereInput =
    pushedFilter === "yes"
      ? { OR: [{ notePushed: true }, { pushRequestedAt: { not: null } }] }
      : pushedFilter === "no"
        ? { notePushed: false, pushRequestedAt: null }
        : {};

  const createdAtClause: Prisma.VendorReengagementWhereInput["createdAt"] =
    from || to
      ? {
          ...(from ? { gte: new Date(from) } : {}),
          ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
        }
      : undefined;

  const where: Prisma.VendorReengagementWhereInput = {
    ...pushedClause,
    ...(createdAtClause ? { createdAt: createdAtClause } : {}),
    ...(team || category || q ? { lead: leadWhere } : {}),
  };

  const results = await prisma.vendorReengagement.findMany({
    where,
    include: { lead: true },
    orderBy: { createdAt: "desc" },
  });

  const rows = results.map((r) => ({
    Name: `${r.lead.firstName ?? ""} ${r.lead.lastName ?? ""}`.trim(),
    "Original Status": r.lead.category,
    "Original Vendor Reason": r.originalVendorReason,
    "Suggested Vendor": r.suggestedVendor ?? "",
    "Employee Count": r.employeeCount ?? "",
    "Pain Points": r.painPoints ?? "",
    Remark: r.remark,
    "Note Pushed": r.notePushed ? "Yes" : "No",
    "HubSpot Link": r.lead.hubspotUrl,
  }));

  const sheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Re-Engagement");
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="re-engagement-${pushedFilter}.xlsx"`,
    },
  });
}
