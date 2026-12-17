import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { TargetLeadsTable, type TargetLeadRow } from "@/components/TargetLeadsTable";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";
import { PushedFilter } from "@/components/PushedFilter";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function TargetLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; pushed?: string }>;
}) {
  const { page, pushed } = await searchParams;
  const currentPage = Math.max(1, parseInt(page ?? "1", 10) || 1);
  const pushedFilter: "all" | "yes" | "no" =
    pushed === "yes" || pushed === "no" ? pushed : "all";

  const where: Prisma.AnalysisResultWhereInput =
    pushedFilter === "all" ? {} : { notePushed: pushedFilter === "yes" };

  const [totalCount, results] = await Promise.all([
    prisma.analysisResult.count({ where }),
    prisma.analysisResult.findMany({
      where,
      include: { lead: true },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const rows: TargetLeadRow[] = results.map((r) => ({
    id: r.id,
    verdict: r.verdict,
    evidence: r.evidence,
    remark: r.remark,
    notePushed: r.notePushed,
    pushRequestedAt: r.pushRequestedAt ? r.pushRequestedAt.toISOString() : null,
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

      <PushedFilter current={pushedFilter} searchParams={{ page, pushed }} />

      {totalCount === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          {pushedFilter === "all"
            ? "No re-approach candidates yet."
            : "No leads match this filter."}
        </div>
      ) : (
        <>
          <TargetLeadsTable rows={rows} />
          <Pagination
            currentPage={currentPage}
            totalCount={totalCount}
            searchParams={{ page, pushed }}
          />
        </>
      )}
    </div>
  );
}
