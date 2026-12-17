import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { ReEngagementTable, type VendorReengagementRow } from "@/components/ReEngagementTable";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";

export const dynamic = "force-dynamic";

export default async function ReEngagementPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page } = await searchParams;
  const currentPage = Math.max(1, parseInt(page ?? "1", 10) || 1);

  const [totalCount, results] = await Promise.all([
    prisma.vendorReengagement.count(),
    prisma.vendorReengagement.findMany({
      include: { lead: true },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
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
        subtitle={`Unapproved / Sent to QA / QA On Hold leads (analyzed after the Day+2 wait) that look re-approachable against a different vendor. ${totalCount} lead(s).`}
      />

      {totalCount === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          No re-engagement opportunities yet.
        </div>
      ) : (
        <>
          <ReEngagementTable rows={rows} />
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
