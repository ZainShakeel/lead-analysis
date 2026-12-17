import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/Badge";
import { IconExternalLink } from "@/components/icons";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";

export const dynamic = "force-dynamic";

const SOURCE_LABELS: Record<string, string> = {
  TargetLead: "Target Leads",
  AlternateNumber: "Alternative Numbers",
  VendorReengagement: "Re-Engagement",
  Direct: "Direct Conversion",
};

// Every known HubSpot conversion (Lifecycle Stage reaching Opportunity+),
// whether or not this system's analysis flagged the lead first. Flagged
// conversions (TargetLead/AlternateNumber/VendorReengagement) came through
// Target Leads / Alternative Numbers / Re-Engagement; "Direct Conversion"
// means the lead converted on its own without ever being flagged here.
export default async function ConversionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page } = await searchParams;
  const currentPage = Math.max(1, parseInt(page ?? "1", 10) || 1);

  const [totalCount, conversions] = await Promise.all([
    prisma.conversion.count(),
    prisma.conversion.findMany({
      include: {
        lead: {
          include: { analysisResult: true, alternateNumber: true, vendorReengagement: true },
        },
      },
      orderBy: { convertedAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  // The Conversion row itself only stores sourceType/convertedAt — the real
  // "why DG flagged this" text lives on whichever of the lead's 3 possible
  // one-to-one analysis relations matches that sourceType.
  function flagReason(c: (typeof conversions)[number]): string | null {
    if (c.sourceType === "TargetLead") return c.lead.analysisResult?.remark ?? c.lead.analysisResult?.evidence ?? null;
    if (c.sourceType === "AlternateNumber") return c.lead.alternateNumber?.researchRemark ?? null;
    if (c.sourceType === "VendorReengagement") return c.lead.vendorReengagement?.remark ?? c.lead.vendorReengagement?.painPoints ?? null;
    return null;
  }

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader
        title="Conversions"
        subtitle={`Leads that converted in HubSpot — flagged by this system's analysis or direct. ${totalCount} lead(s).`}
      />

      {totalCount === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          No conversions recorded yet.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-[#E6E6E6] bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-[#F7F9F5] text-left text-[#072929]/70">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Flagged From</th>
                  <th className="px-4 py-3 font-medium">Why DG Flagged It</th>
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
                      <Badge tone={c.sourceType === "Direct" ? "neutral" : "accent"}>
                        {SOURCE_LABELS[c.sourceType] ?? c.sourceType}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 max-w-sm text-gray-600">
                      {flagReason(c) ?? <span className="text-gray-300">—</span>}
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
          <Pagination currentPage={currentPage} totalCount={totalCount} searchParams={{ page }} />
        </>
      )}
    </div>
  );
}
