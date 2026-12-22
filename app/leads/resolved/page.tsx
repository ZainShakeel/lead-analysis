import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";
import { CATEGORY_LABELS } from "@/lib/categoryMap";
import { IconExternalLink } from "@/components/icons";
import { SearchBar } from "@/components/SearchBar";
import { buildLeadSearchWhere } from "@/lib/leadQuery";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

// Leads the D+2 Checker confirmed were still in their original category
// (not CF-converted) but had no genuine re-approach signal from Day-0
// analysis — closed out here instead of going to Re-Engagement, so that
// tab only ever holds leads that can actually be re-approached.
export default async function ResolvedPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const { page, q } = await searchParams;
  const currentPage = Math.max(1, parseInt(page ?? "1", 10) || 1);

  const where: Prisma.LeadWhereInput = { stage: "Resolved", ...buildLeadSearchWhere(q) };

  const [totalCount, leads] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      orderBy: { d2CheckCompletedAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader
        title="Resolved — No Re-approach Signal"
        subtitle={`Leads confirmed via the D+2 Checker to still be in their original category, but with no genuine re-approach signal from Day-0 analysis — closed out instead of sent to Re-Engagement. ${totalCount} lead(s).`}
      />
      <div className="mb-4">
        <SearchBar />
      </div>
      <div className="rounded-xl border border-[#E4E4E4] bg-white overflow-hidden">
        {leads.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-500">No leads here yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 border-b border-[#E4E4E4]">
                  <th className="px-4 py-2 font-medium">Lead</th>
                  <th className="px-4 py-2 font-medium">Original Category</th>
                  <th className="px-4 py-2 font-medium">Status Change Date</th>
                  <th className="px-4 py-2 font-medium">Resolved On</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id} className="border-b border-[#F0F0F0] last:border-0">
                    <td className="px-4 py-3 font-medium text-[#072929] whitespace-nowrap">
                      {lead.firstName} {lead.lastName ?? ""}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{CATEGORY_LABELS[lead.category]}</td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {lead.statusChangeDate
                        ? new Date(lead.statusChangeDate).toLocaleDateString(undefined, { dateStyle: "medium" })
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {lead.d2CheckCompletedAt
                        ? new Date(lead.d2CheckCompletedAt).toLocaleDateString(undefined, { dateStyle: "medium" })
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={lead.hubspotUrl}
                        target="_blank"
                        rel="noreferrer"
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
      <Pagination currentPage={currentPage} totalCount={totalCount} searchParams={{ page, q }} />
    </div>
  );
}
