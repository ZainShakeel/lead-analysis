import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/Badge";
import { IconExternalLink } from "@/components/icons";

export const dynamic = "force-dynamic";

const SOURCE_LABELS: Record<string, string> = {
  TargetLead: "Target Leads",
  AlternateNumber: "Alternative Numbers",
  VendorReengagement: "Re-Engagement",
};

// Leads originally flagged in Target Leads / Alternative Numbers /
// Re-Engagement that later actually converted in HubSpot. Populated by a
// future HubSpot-polling job (not built yet) via POST /api/conversions —
// this page just lists whatever has been recorded so far.
export default async function ConversionsPage() {
  const conversions = await prisma.conversion.findMany({
    include: { lead: true },
    orderBy: { convertedAt: "desc" },
    take: 200,
  });

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader
        title="Conversions"
        subtitle={`Flagged leads that later converted in HubSpot. ${conversions.length} lead(s).`}
      />

      {conversions.length === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          No conversions recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E6E6E6] bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-[#F7F9F5] text-left text-[#072929]/70">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Flagged From</th>
                <th className="px-4 py-3 font-medium">Converted</th>
                <th className="px-4 py-3 font-medium">Lifecycle Stage</th>
                <th className="px-4 py-3 font-medium">HubSpot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EE]">
              {conversions.map((c) => (
                <tr key={c.id} className="hover:bg-[#F7F9F5] transition-colors">
                  <td className="px-4 py-2.5 font-medium text-[#072929] whitespace-nowrap">
                    {c.lead.firstName} {c.lead.lastName}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge tone="neutral">{SOURCE_LABELS[c.sourceType] ?? c.sourceType}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">
                    {new Date(c.convertedAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-2.5 text-gray-600">{c.lifecycleStageAtConversion ?? "—"}</td>
                  <td className="px-4 py-2.5">
                    <a
                      href={c.lead.hubspotUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#072929] font-medium hover:text-[#5f9132] whitespace-nowrap"
                    >
                      Open <IconExternalLink width={14} height={14} />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
