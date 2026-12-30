import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { LeadNurturingTable, type LeadNurturingRow } from "@/components/LeadNurturingTable";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";
import { DerivedTabFilters } from "@/components/DerivedTabFilters";
import { ExportButton } from "@/components/ExportButton";
import { SearchBar } from "@/components/SearchBar";
import { SOURCE_LABEL_TO_DB_VALUE, type SourceOption } from "@/lib/sourceLabels";
import { getVendorCategoryOptions } from "@/lib/vendorCategoryOptions";
import { buildLeadSearchWhere } from "@/lib/leadQuery";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function LeadNurturingPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    team?: string;
    category?: string;
    reason?: string;
    q?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const { page, team, category, reason, q, from, to } = await searchParams;
  const currentPage = Math.max(1, parseInt(page ?? "1", 10) || 1);

  // SMS leads (placeholder "+1XXXXXXXXXX@sms.com" email, no real email on
  // file) are excluded from Lead Nurturing entirely — they aren't useful for
  // an email/drip nurture track since there's no real email to send to.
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

  const [totalCount, leads, categoryOptions] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      include: { alternateNumber: true },
      orderBy: { leadDate: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    getVendorCategoryOptions(),
  ]);

  const rows: LeadNurturingRow[] = leads.map((lead) => {
    const alt = lead.alternateNumber;
    const isDnc = alt?.verificationStatus.includes("DO NOT CALL") ?? false;
    return {
      id: lead.id,
      leadDate: lead.leadDate ? lead.leadDate.toISOString() : null,
      firstName: lead.firstName,
      lastName: lead.lastName,
      email: lead.email,
      phone: lead.phone,
      hubspotUrl: lead.hubspotUrl,
      reason: isDnc ? "dnc" : "not-found",
      originalNumber: alt?.originalNumber ?? null,
      alternateNumber: alt?.alternateNumber && alt.alternateNumber !== "PENDING_RESEARCH" ? alt.alternateNumber : null,
    };
  });

  const exportQuery = new URLSearchParams();
  if (team) exportQuery.set("team", team);
  if (category) exportQuery.set("category", category);
  if (reason) exportQuery.set("reason", reason);
  if (q) exportQuery.set("q", q);
  if (from) exportQuery.set("from", from);
  if (to) exportQuery.set("to", to);
  const exportQs = exportQuery.toString();

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader
        title="Lead Nurturing"
        subtitle={`Leads with no findable alternate number, or whose only number is DNC-listed — moved out of active calling into a slower nurture track. ${totalCount} lead(s).`}
      />

      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <div className="flex items-center flex-wrap gap-3">
          <DerivedTabFilters
            categoryOptions={categoryOptions}
            reasonOptions={[
              ["nfa", "NFA"],
              ["dnc", "DNC"],
            ]}
          />
          <SearchBar />
        </div>
        <ExportButton href={`/api/lead-nurturing/export${exportQs ? `?${exportQs}` : ""}`} />
      </div>

      {totalCount === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          {!team && !category && !q && !from && !to ? "No leads in nurturing yet." : "No leads match this filter."}
        </div>
      ) : (
        <>
          <LeadNurturingTable rows={rows} />
          <Pagination
            currentPage={currentPage}
            totalCount={totalCount}
            searchParams={{ page, team, category, reason, q, from, to }}
          />
        </>
      )}
    </div>
  );
}
