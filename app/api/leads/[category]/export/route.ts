import { prisma } from "@/lib/prisma";
import { buildLeadWhere, type LeadSearchParams } from "@/lib/leadQuery";
import { CATEGORY_LABELS, SLUG_TO_CATEGORY } from "@/lib/categoryMap";
import * as XLSX from "xlsx";

export const dynamic = "force-dynamic";

// Exports a base category tab (NI/NQL/Unresponsive/Sent to QA/QA On
// Hold/Unapproved) as .xlsx, honoring the same filters as the page
// (source/owner/from/to/vendorCategory) with no row limit.
export async function GET(req: Request, context: { params: Promise<{ category: string }> }) {
  const { category: slug } = await context.params;
  const category = SLUG_TO_CATEGORY[slug];
  if (!category) {
    return new Response("Unknown category", { status: 404 });
  }

  const { searchParams: url } = new URL(req.url);
  const params: LeadSearchParams = {
    source: url.get("source") ?? undefined,
    owner: url.get("owner") ?? undefined,
    from: url.get("from") ?? undefined,
    to: url.get("to") ?? undefined,
    vendorCategory: url.get("vendorCategory") ?? undefined,
  };

  const where = buildLeadWhere(params);
  where.category = category;
  where.stage = "Base";

  const leads = await prisma.lead.findMany({ where, orderBy: { leadDate: "desc" } });

  const rows = leads.map((lead) => ({
    "Lead Date": lead.leadDate ? new Date(lead.leadDate).toLocaleDateString() : "",
    "Full Name": `${lead.firstName ?? ""} ${lead.lastName ?? ""}`.trim(),
    Email: lead.email ?? "",
    "Phone Number": lead.phone ?? "",
    "HubSpot Link": lead.hubspotUrl,
  }));

  const sheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, CATEGORY_LABELS[category]);
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${slug}-leads.xlsx"`,
    },
  });
}
