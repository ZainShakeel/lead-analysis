import { prisma } from "@/lib/prisma";
import { buildLeadWhere, type LeadSearchParams } from "@/lib/leadQuery";
import { LeadTable } from "@/components/LeadTable";
import { LeadFilters } from "@/components/LeadFilters";
import { PageHeader } from "@/components/PageHeader";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";
import { ExportButton } from "@/components/ExportButton";
import { SearchBar } from "@/components/SearchBar";
import { CATEGORY_SLUGS } from "@/lib/categoryMap";
import type { LeadCategory } from "@prisma/client";

// Shared renderer for the 6 base category tabs. Each route's page.tsx is a
// thin wrapper that calls this with its own category + title, so Next.js
// still gets one real file per route while the logic lives in one place.
export async function renderCategoryPage(
  category: LeadCategory,
  title: string,
  searchParams: LeadSearchParams
) {
  const where = buildLeadWhere(searchParams);
  where.category = category;
  // Base tab only shows leads still in the base stage — once a lead moves
  // to a derived tab (Target Leads / Alternative Numbers / Re-Engagement)
  // it disappears from here so it never shows in two tabs at once.
  where.stage = "Base";

  const currentPage = Math.max(1, parseInt(searchParams.page ?? "1", 10) || 1);

  const [totalCount, leads, vendorCategoryRows] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      orderBy: { leadDate: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.lead.findMany({
      where: { vendorCategory: { not: null } },
      select: { vendorCategory: true },
      distinct: ["vendorCategory"],
    }),
  ]);

  // QA On Hold is the one base tab with extra structured analysis columns
  // (pain point / employee count / suggested vendor) — fetched only here.
  let analysisByLeadId: Record<string, import("@prisma/client").QAOnHoldAnalysis> | undefined;
  if (category === "QAOnHold" && leads.length > 0) {
    const analyses = await prisma.qAOnHoldAnalysis.findMany({
      where: { leadId: { in: leads.map((l) => l.id) } },
    });
    analysisByLeadId = Object.fromEntries(analyses.map((a) => [a.leadId, a]));
  }

  const categoryOptions = Array.from(
    new Set(
      vendorCategoryRows.flatMap((row) =>
        (row.vendorCategory ?? "").split(";").map((t) => t.trim()).filter(Boolean)
      )
    )
  ).sort();

  const exportQuery = new URLSearchParams();
  for (const key of ["source", "owner", "from", "to", "vendorCategory", "q"] as const) {
    const value = searchParams[key];
    if (value) exportQuery.set(key, value);
  }
  const exportQs = exportQuery.toString();
  const exportHref = `/api/leads/${CATEGORY_SLUGS[category]}/export${exportQs ? `?${exportQs}` : ""}`;

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader title={title} subtitle={`${totalCount} lead(s)`} />
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <SearchBar />
          <LeadFilters categoryOptions={categoryOptions} />
        </div>
        <ExportButton href={exportHref} />
      </div>
      <LeadTable leads={leads} analysisByLeadId={analysisByLeadId} />
      <Pagination
        currentPage={currentPage}
        totalCount={totalCount}
        searchParams={searchParams as Record<string, string | undefined>}
      />
    </div>
  );
}
