import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { AlternativeNumbersTable, type AlternateNumberRow } from "@/components/AlternativeNumbersTable";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";
import { PushedFilter } from "@/components/PushedFilter";
import { ExportButton } from "@/components/ExportButton";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function AlternativeNumbersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; pushed?: string }>;
}) {
  const { page, pushed } = await searchParams;
  const currentPage = Math.max(1, parseInt(page ?? "1", 10) || 1);
  const pushedFilter: "all" | "yes" | "no" =
    pushed === "yes" || pushed === "no" ? pushed : "all";

  const where: Prisma.AlternateNumberWhereInput =
    pushedFilter === "all" ? {} : { notePushed: pushedFilter === "yes" };

  const [totalCount, results] = await Promise.all([
    prisma.alternateNumber.count({ where }),
    prisma.alternateNumber.findMany({
      where,
      include: { lead: true },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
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
        <PushedFilter current={pushedFilter} searchParams={{ page, pushed }} />
        <ExportButton href={`/api/alternative-numbers/export${pushedFilter !== "all" ? `?pushed=${pushedFilter}` : ""}`} />
      </div>

      {totalCount === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          {pushedFilter === "all"
            ? "No alternate numbers found yet."
            : "No leads match this filter."}
        </div>
      ) : (
        <>
          <AlternativeNumbersTable rows={rows} />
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
