import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { D2CheckerTable, type D2CheckerRow } from "@/components/D2CheckerTable";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";
import { D2CategoryFilter } from "@/components/D2CategoryFilter";
import type { Prisma, LeadCategory } from "@prisma/client";

export const dynamic = "force-dynamic";

const D2_CATEGORIES: LeadCategory[] = ["Unapproved", "SentToQA", "QAOnHold"];

export default async function D2CheckerPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; leadCategory?: string }>;
}) {
  const { page, leadCategory } = await searchParams;
  const currentPage = Math.max(1, parseInt(page ?? "1", 10) || 1);

  const where: Prisma.LeadWhereInput = {
    stage: "Base",
    category:
      leadCategory && D2_CATEGORIES.includes(leadCategory as LeadCategory)
        ? (leadCategory as LeadCategory)
        : { in: D2_CATEGORIES },
  };

  const [totalCount, leads] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      orderBy: { statusChangeDate: "asc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const rows: D2CheckerRow[] = leads.map((l) => ({
    id: l.id,
    firstName: l.firstName,
    lastName: l.lastName,
    category: l.category,
    hubspotUrl: l.hubspotUrl,
    statusChangeDate: l.statusChangeDate ? l.statusChangeDate.toISOString() : null,
    d2CheckRequestedAt: l.d2CheckRequestedAt ? l.d2CheckRequestedAt.toISOString() : null,
  }));

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader
        title="D+2 Checker"
        subtitle={`Unapproved / Sent to QA / QA On Hold leads wait here until 2 days after their status change date, so a human operator can verify in HubSpot that the CF team hasn't already converted them before vendor-reengagement analysis runs. ${totalCount} lead(s) waiting or ready.`}
      />
      <D2CategoryFilter current={leadCategory} searchParams={{ page, leadCategory }} categories={D2_CATEGORIES} />
      <D2CheckerTable rows={rows} />
      <Pagination
        currentPage={currentPage}
        totalCount={totalCount}
        searchParams={{ page, leadCategory }}
      />
    </div>
  );
}
