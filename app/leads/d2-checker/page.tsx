import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { D2CheckerTable, type D2CheckerRow } from "@/components/D2CheckerTable";

export const dynamic = "force-dynamic";

export default async function D2CheckerPage() {
  const leads = await prisma.lead.findMany({
    where: {
      stage: "Base",
      category: { in: ["Unapproved", "SentToQA", "QAOnHold"] },
    },
    orderBy: { statusChangeDate: "asc" },
  });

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
        subtitle={`Unapproved / Sent to QA / QA On Hold leads wait here until 2 days after their status change date, so a human operator can verify in HubSpot that the CF team hasn't already converted them before vendor-reengagement analysis runs. ${rows.length} lead(s) waiting or ready.`}
      />
      <D2CheckerTable rows={rows} />
    </div>
  );
}
