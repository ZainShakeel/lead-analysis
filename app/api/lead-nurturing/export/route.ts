import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";
import { SOURCE_LABEL_TO_DB_VALUE, type SourceOption } from "@/lib/sourceLabels";
import { buildLeadSearchWhere } from "@/lib/leadQuery";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

// Exports the Lead Nurturing tab as .xlsx, honoring the same
// team/category/reason/q/from/to filters as the page, with no row limit.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const team = searchParams.get("team");
  const category = searchParams.get("category");
  const reason = searchParams.get("reason");
  const q = searchParams.get("q") ?? undefined;
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;

  const where: Prisma.LeadWhereInput = {
    stage: "LeadNurturing",
    NOT: { email: { endsWith: "@sms.com" } },
    ...buildLeadSearchWhere(q),
  };
  if (team) {
    where.recentLeadSource = SOURCE_LABEL_TO_DB_VALUE[team as SourceOption] ?? team;
  }
  if (category) {
    where.vendorCategory = { contains: category, mode: "insensitive" };
  }
  if (reason === "dnc") {
    where.alternateNumber = { is: { verificationStatus: { contains: "DO NOT CALL" } } };
  } else if (reason === "nfa") {
    where.alternateNumber = { is: { NOT: { verificationStatus: { contains: "DO NOT CALL" } } } };
  }
  if (from || to) {
    where.leadDate = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
    };
  }

  const leads = await prisma.lead.findMany({
    where,
    include: { alternateNumber: true },
    orderBy: { leadDate: "desc" },
  });

  const rows = leads.map((lead) => {
    const alt = lead.alternateNumber;
    const isDnc = alt?.verificationStatus.includes("DO NOT CALL") ?? false;
    return {
      "Lead Date": lead.leadDate ? lead.leadDate.toLocaleDateString() : "",
      "Full Name": `${lead.firstName ?? ""} ${lead.lastName ?? ""}`.trim(),
      Email: lead.email ?? "",
      "Phone Number": lead.phone ?? "",
      Reason: isDnc ? "DNC" : "NFA",
      "Original Number": alt?.originalNumber ?? "",
      "Alternate Number": alt?.alternateNumber && alt.alternateNumber !== "PENDING_RESEARCH" ? alt.alternateNumber : "",
      "HubSpot Link": lead.hubspotUrl,
    };
  });

  const sheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Lead Nurturing");
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="lead-nurturing.xlsx"`,
    },
  });
}
