import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { AlternativeNumbersTable, type AlternateNumberRow } from "@/components/AlternativeNumbersTable";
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

export default async function AlternativeNumbersPage({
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

  // Leads whose research concluded "no number found" or "DNC" move to the
  // Lead Nurturing stage — exclude them here so a lead never shows in both
  // tabs at once (the AlternateNumber row itself stays, Lead Nurturing
  // reads it for the reason).
  const leadWhere: Prisma.LeadWhereInput = { stage: { not: "LeadNurturing" }, ...buildLeadSearchWhere(q) };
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
  const pushedClause: Prisma.AlternateNumberWhereInput =
    pushedFilter === "yes"
      ? { OR: [{ notePushed: true }, { pushRequestedAt: { not: null } }] }
      : pushedFilter === "no"
        ? { notePushed: false, pushRequestedAt: null }
        : {};

  const createdAtClause: Prisma.AlternateNumberWhereInput["createdAt"] =
    from || to
      ? {
          ...(from ? { gte: new Date(from) } : {}),
          ...(to ? { lte: new Date(`${to}T23:59:59.999`) } : {}),
        }
      : undefined;

  const where: Prisma.AlternateNumberWhereInput = {
    ...pushedClause,
    ...(createdAtClause ? { createdAt: createdAtClause } : {}),
    lead: leadWhere,
  };

  const [totalCount, results, categoryOptions] = await Promise.all([
    prisma.alternateNumber.count({ where }),
    prisma.alternateNumber.findMany({
      where,
      include: { lead: true },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    getVendorCategoryOptions(),
  ]);

  const rows: AlternateNumberRow[] = results.map((r) => ({
    id: r.id,
    originalNumber: r.originalNumber,
    alternateNumber: r.alternateNumber,
    source: r.source,
    verificationStatus: r.verificationStatus,
    researchRemark: r.researchRemark,
    notePushed: r.notePushed,
    pushRequestedAt: r.pushRequestedAt ? r.pushRequestedAt.toISOString() : null,
    hasActivitySincePush: r.hasActivitySincePush,
    lead: {
      firstName: r.lead.firstName,
      lastName: r.lead.lastName,
      hubspotUrl: r.lead.hubspotUrl,
    },
  }));

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader
        title="Alternative Numbers"
        subtitle={`Unresponsive leads, and NI leads with a number/contact issue, that have a researched alternate number. ${totalCount} lead(s).`}
      />

      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <div className="flex items-center flex-wrap gap-3">
          <PushedFilter current={pushedFilter} searchParams={{ page, pushed, team, category, q, from, to }} />
          <DerivedTabFilters categoryOptions={categoryOptions} />
          <SearchBar />
        </div>
        <ExportButton
          href={`/api/alternative-numbers/export?${new URLSearchParams({
            ...(pushedFilter !== "all" ? { pushed: pushedFilter } : {}),
            ...(team ? { team } : {}),
            ...(category ? { category } : {}),
            ...(q ? { q } : {}),
            ...(from ? { from } : {}),
            ...(to ? { to } : {}),
          }).toString()}`}
        />
      </div>

      {totalCount === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          {pushedFilter === "all" && !team && !category && !q && !from && !to
            ? "No alternate numbers found yet."
            : "No leads match this filter."}
        </div>
      ) : (
        <>
          <AlternativeNumbersTable rows={rows} />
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
