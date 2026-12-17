import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { AlternativeNumbersTable, type AlternateNumberRow } from "@/components/AlternativeNumbersTable";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";

export const dynamic = "force-dynamic";

export default async function AlternativeNumbersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page } = await searchParams;
  const currentPage = Math.max(1, parseInt(page ?? "1", 10) || 1);

  const [totalCount, results] = await Promise.all([
    prisma.alternateNumber.count(),
    prisma.alternateNumber.findMany({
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

      {totalCount === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          No alternate numbers found yet.
        </div>
      ) : (
        <>
          <AlternativeNumbersTable rows={rows} />
          <Pagination
            currentPage={currentPage}
            totalCount={totalCount}
            searchParams={{ page }}
          />
        </>
      )}
    </div>
  );
}
