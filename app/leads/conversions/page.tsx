import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { IconExternalLink } from "@/components/icons";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";
import { ExpandableNote } from "@/components/ExpandableNote";
import { ConversionsFilter } from "@/components/ConversionsFilter";
import { SearchBar } from "@/components/SearchBar";
import { buildLeadSearchWhere } from "@/lib/leadQuery";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function ConversionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; vendor?: string; from?: string; to?: string; q?: string }>;
}) {
  const { page, vendor, from, to, q } = await searchParams;
  const currentPage = Math.max(1, parseInt(page ?? "1", 10) || 1);

  const where: Prisma.ConversionWhereInput = {};
  if (vendor) where.vendor = vendor;
  if (from || to) {
    where.convertedAt = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(`${to}T23:59:59.999Z`) } : {}),
    };
  }
  const leadSearch = buildLeadSearchWhere(q);
  if (leadSearch.OR) where.lead = { ...(where.lead as Prisma.LeadWhereInput), ...leadSearch };

  const [totalCount, conversions, vendorRows] = await Promise.all([
    prisma.conversion.count({ where }),
    prisma.conversion.findMany({
      where,
      include: { lead: true },
      orderBy: { convertedAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.conversion.findMany({
      where: { vendor: { not: null } },
      select: { vendor: true },
      distinct: ["vendor"],
    }),
  ]);

  const vendorOptions = Array.from(
    new Set(vendorRows.map((r) => r.vendor).filter((v): v is string => !!v))
  ).sort((a, b) => a.localeCompare(b));

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader
        title="Conversions"
        subtitle={`Leads that converted in HubSpot — flagged by this system's analysis or direct. ${totalCount} lead(s).`}
      />

      <div className="flex items-center flex-wrap gap-3 mb-4">
        <ConversionsFilter vendorOptions={vendorOptions} />
        <SearchBar />
      </div>

      {totalCount === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          {vendor || from || to || q ? "No conversions match this filter." : "No conversions recorded yet."}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-[#E6E6E6] bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-[#F7F9F5] text-left text-[#072929]/70">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Vendor</th>
                  <th className="px-4 py-3 font-medium">DG Note</th>
                  <th className="px-4 py-3 font-medium">Converted</th>
                  <th className="px-4 py-3 font-medium">HubSpot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F0EE]">
                {conversions.map((c) => (
                  <tr key={c.id} className="align-top hover:bg-[#F7F9F5] transition-colors">
                    <td className="px-4 py-3 font-medium text-[#072929] whitespace-nowrap">
                      {c.lead.firstName} {c.lead.lastName}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {c.vendor ?? <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {c.dgNote ? <ExpandableNote text={c.dgNote} /> : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {new Date(c.convertedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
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
          <Pagination currentPage={currentPage} totalCount={totalCount} searchParams={{ page, vendor, from, to, q }} />
        </>
      )}
    </div>
  );
}
