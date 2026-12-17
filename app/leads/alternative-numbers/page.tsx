import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { AlternativeNumbersTable, type AlternateNumberRow } from "@/components/AlternativeNumbersTable";

export const dynamic = "force-dynamic";

export default async function AlternativeNumbersPage() {
  const results = await prisma.alternateNumber.findMany({
    include: { lead: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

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
        subtitle={`Unresponsive leads, and NI leads with a number/contact issue, that have a researched alternate number. ${results.length} lead(s).`}
      />

      {results.length === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          No alternate numbers found yet.
        </div>
      ) : (
        <AlternativeNumbersTable rows={rows} />
      )}
    </div>
  );
}
