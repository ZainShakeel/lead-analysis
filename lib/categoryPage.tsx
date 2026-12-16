import { prisma } from "@/lib/prisma";
import { buildLeadWhere, type LeadSearchParams } from "@/lib/leadQuery";
import { LeadTable } from "@/components/LeadTable";
import { LeadFilters } from "@/components/LeadFilters";
import { PageHeader } from "@/components/PageHeader";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";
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

  const [totalCount, leads] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      orderBy: { leadDate: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader title={title} subtitle={`${totalCount} lead(s)`} />
      <LeadFilters />
      <LeadTable leads={leads} />
      <Pagination
        currentPage={currentPage}
        totalCount={totalCount}
        searchParams={searchParams as Record<string, string | undefined>}
      />
    </div>
  );
}
