import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { TargetLeadsTable, type TargetLeadRow } from "@/components/TargetLeadsTable";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";
import { PushedFilter } from "@/components/PushedFilter";
import { LeadCategoryFilter } from "@/components/LeadCategoryFilter";
import { DerivedTabFilters } from "@/components/DerivedTabFilters";
import { ExportButton } from "@/components/ExportButton";
import { SearchBar } from "@/components/SearchBar";
import { SOURCE_LABEL_TO_DB_VALUE, type SourceOption } from "@/lib/sourceLabels";
import { getVendorCategoryOptions } from "@/lib/vendorCategoryOptions";
import { buildLeadSearchWhere } from "@/lib/leadQuery";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function TargetLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    pushed?: string;
    team?: string;
    category?: string;
    leadCategory?: string;
    q?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const { page, pushed, team, category, leadCategory, q, from, to } = await searchParams;
  const currentPage = Math.max(1, parseInt(page ?? "1", 10) || 1);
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

  // "Pushed" means the Push button was clicked (pushRequestedAt set) even
  // before the Chrome-extension operator has actually written the note to
  // HubSpot and flipped notePushed — matches the "Pushed" badge shown in
  // PushStatus.tsx, so clicking Push immediately moves a row into this filter.
  const pushedClause: Prisma.AnalysisResultWhereInput =
    pushedFilter === "yes"
      ? { OR: [{ notePushed: true }, { pushRequestedAt: { not: null } }] }
      : pushedFilter === "no"
        ? { notePushed: false, pushRequestedAt: null }
        : {};

  // Scoped by the lead's current stage, not just verdict: a lead can have
  // an old verdict="Invalid" AnalysisResult left over from before it moved
  // on to Lead Nurturing/Alternative Numbers/etc — stage is what actually
  // reflects where the lead lives now, which is what the main dashboard's
  // Target Leads count uses too, so the two numbers stay in sync.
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

  const [totalCount, results, categoryOptions] = await Promise.all([
    prisma.analysisResult.count({ where }),
    prisma.analysisResult.findMany({
      where,
      include: { lead: true },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    getVendorCategoryOptions(),
  ]);

  const rows: TargetLeadRow[] = results.map((r) => ({
    id: r.id,
    verdict: r.verdict,
    evidence: r.evidence,
    remark: r.remark,
    notePushed: r.notePushed,
    pushRequestedAt: r.pushRequestedAt ? r.pushRequestedAt.toISOString() : null,
    hasActivitySincePush: r.hasActivitySincePush,
    lead: {
      firstName: r.lead.firstName,
      lastName: r.lead.lastName,
      category: r.lead.category,
      hubspotUrl: r.lead.hubspotUrl,
    },
  }));

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader
        title="Target Leads"
        subtitle={`NI/NQL leads flagged for re-approach — the SDR's status marking did not hold up against call-transcript evidence. ${totalCount} lead(s).`}
      />

      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <div className="flex items-center flex-wrap gap-3">
          <PushedFilter current={pushedFilter} searchParams={{ page, pushed, team, category, leadCategory, q, from, to }} />
          <LeadCategoryFilter
            current={leadCategory}
            searchParams={{ page, pushed, team, category, leadCategory, q, from, to }}
          />
          <DerivedTabFilters categoryOptions={categoryOptions} />
          <SearchBar />
        </div>
        <ExportButton
          href={`/api/target-leads/export?${new URLSearchParams({
            ...(pushedFilter !== "all" ? { pushed: pushedFilter } : {}),
            ...(team ? { team } : {}),
            ...(category ? { category } : {}),
            ...(leadCategory ? { leadCategory } : {}),
            ...(q ? { q } : {}),
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
          }).toString()}`}
        />
      </div>

      {totalCount === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          {pushedFilter === "all" && !team && !category && !leadCategory && !q && !from && !to
            ? "No re-approach candidates yet."
            : "No leads match this filter."}
        </div>
      ) : (
        <>
          <TargetLeadsTable rows={rows} />
          <Pagination
            currentPage={currentPage}
            totalCount={totalCount}
            searchParams={{ page, pushed, team, category, leadCategory, q, from, to }}
          />
        </>
      )}
    </div>
  );
}
