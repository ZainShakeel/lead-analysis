import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

// Exports the Re-Engagement Opportunities tab as .xlsx, honoring the same
// "pushed" filter the page uses (?pushed=all|yes|no), with no row limit.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pushed = searchParams.get("pushed");
  const pushedFilter: "all" | "yes" | "no" =
    pushed === "yes" || pushed === "no" ? pushed : "all";

  const where: Prisma.VendorReengagementWhereInput =
    pushedFilter === "all" ? {} : { notePushed: pushedFilter === "yes" };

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
