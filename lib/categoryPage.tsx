import { prisma } from "@/lib/prisma";
import { buildLeadWhere, type LeadSearchParams } from "@/lib/leadQuery";
import { LeadTable } from "@/components/LeadTable";
import { LeadFilters } from "@/components/LeadFilters";
import { PageHeader } from "@/components/PageHeader";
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

  const leads = await prisma.lead.findMany({
    where,
    orderBy: { leadDate: "desc" },
    take: 200,
  });

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader title={title} subtitle={`${leads.length} lead(s) shown (max 200)`} />
      <LeadFilters />
      <LeadTable leads={leads} />
    </div>
  );
}
