import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/Badge";
import { IconExternalLink } from "@/components/icons";
import { PushStatus } from "@/components/PushStatus";

export const dynamic = "force-dynamic";

export default async function AlternativeNumbersPage() {
  const results = await prisma.alternateNumber.findMany({
    include: { lead: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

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
        <div className="overflow-x-auto rounded-xl border border-[#E6E6E6] bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-[#F7F9F5] text-left text-[#072929]/70">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Original Number</th>
                <th className="px-4 py-3 font-medium">Alternate Number</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Verification</th>
                <th className="px-4 py-3 font-medium">Remark</th>
                <th className="px-4 py-3 font-medium">Note Pushed</th>
                <th className="px-4 py-3 font-medium">HubSpot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EE]">
              {results.map((r, i) => (
                <tr key={r.id} className={i % 2 === 1 ? "bg-[#FBFBFA]" : undefined}>
                  <td className="px-4 py-2.5 font-medium text-[#072929] whitespace-nowrap">
                    {r.lead.firstName} {r.lead.lastName}
                  </td>
                  <td className="px-4 py-2.5 text-gray-600">{r.originalNumber ?? "—"}</td>
                  <td className="px-4 py-2.5 font-medium text-[#072929]">{r.alternateNumber}</td>
                  <td className="px-4 py-2.5">
                    <Badge tone="neutral">{r.source}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-gray-600">{r.verificationStatus}</td>
                  <td className="px-4 py-2.5 max-w-xs truncate text-gray-600">{r.researchRemark}</td>
                  <td className="px-4 py-2.5">
                    <PushStatus
                      notePushed={r.notePushed}
                      pushRequestedAt={r.pushRequestedAt}
                      pushEndpoint={`/api/alternative-numbers/${r.id}/push`}
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <a
                      href={r.lead.hubspotUrl}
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
