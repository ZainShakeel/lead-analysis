import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { ReEngagementTable, type VendorReengagementRow } from "@/components/ReEngagementTable";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";
import { PushedFilter } from "@/components/PushedFilter";
import { DerivedTabFilters } from "@/components/DerivedTabFilters";
import { ExportButton } from "@/components/ExportButton";
import { SearchBar } from "@/components/SearchBar";
import { SOURCE_LABEL_TO_DB_VALUE, type SourceOption } from "@/lib/sourceLabels";
import { getVendorCategoryOptions } from "@/lib/vendorCategoryOptions";
import { buildLeadSearchWhere } from "@/lib/leadQuery";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function ReEngagementPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    pushed?: string;
    team?: string;
    category?: string;
    q?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const { page, pushed, team, category, q, from, to } = await searchParams;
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

  // "Pushed" means the Push button was clicked (pushRequestedAt set) even
  // before the Chrome-extension operator has actually written the note to
  // HubSpot and flipped notePushed — matches the "Pushed" badge shown in
  // PushStatus.tsx, so clicking Push immediately moves a row into this filter.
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

  const [totalCount, results, categoryOptions] = await Promise.all([
    prisma.vendorReengagement.count({ where }),
    prisma.vendorReengagement.findMany({
      where,
      include: { lead: true },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    getVendorCategoryOptions(),
  ]);

  const rows: VendorReengagementRow[] = results.map((r) => ({
    id: r.id,
    originalVendorReason: r.originalVendorReason,
    suggestedVendor: r.suggestedVendor,
    employeeCount: r.employeeCount,
    painPoints: r.painPoints,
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
        title="Re-Engagement Opportunities"
        subtitle={`Unapproved / Sent to QA / QA On Hold leads that passed the D+2 Checker (confirmed not already converted by CF) and look re-approachable against a different vendor. ${totalCount} lead(s).`}
      />

      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <div className="flex items-center flex-wrap gap-3">
          <PushedFilter current={pushedFilter} searchParams={{ page, pushed, team, category, q, from, to }} />
          <SearchBar />
        </div>
        <ExportButton
          href={`/api/vendor-reengagement/export?${new URLSearchParams({
            ...(pushedFilter !== "all" ? { pushed: pushedFilter } : {}),
            ...(team ? { team } : {}),
            ...(category ? { category } : {}),
            ...(q ? { q } : {}),
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
          }).toString()}`}
        />
      </div>

      <DerivedTabFilters categoryOptions={categoryOptions} />

      {totalCount === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          {pushedFilter === "all" && !team && !category && !q && !from && !to
            ? "No re-engagement opportunities yet."
            : "No leads match this filter."}
        </div>
      ) : (
        <>
          <ReEngagementTable rows={rows} />
          <Pagination
            currentPage={currentPage}
            totalCount={totalCount}
            searchParams={{ page, pushed, team, category, q, from, to }}
          />
        </>
      )}
    </div>
  );
}
