import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { TargetLeadsTable, type TargetLeadRow } from "@/components/TargetLeadsTable";

export const dynamic = "force-dynamic";

export default async function TargetLeadsPage() {
  const results = await prisma.analysisResult.findMany({
    include: { lead: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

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
        subtitle={`NI/NQL leads flagged for re-approach — the SDR's status marking did not hold up against call-transcript evidence. ${results.length} lead(s).`}
      />

      {results.length === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          No re-approach candidates yet.
        </div>
      ) : (
        <TargetLeadsTable rows={rows} />
      )}
    </div>
  );
}
