import type { Lead } from "@prisma/client";
import { CategoryBadge } from "@/components/Badge";
import { IconExternalLink } from "@/components/icons";

export function LeadTable({ leads }: { leads: Lead[] }) {
  if (leads.length === 0) {
    return (
      <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
        No leads in this view.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[#E6E6E6] bg-white shadow-sm">
      <table className="min-w-full text-sm">
        <thead className="bg-[#F7F9F5] text-left text-[#072929]/70">
          <tr>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Category</th>
            <th className="px-4 py-3 font-medium">Email</th>
            <th className="px-4 py-3 font-medium">Phone</th>
            <th className="px-4 py-3 font-medium">Source</th>
            <th className="px-4 py-3 font-medium">Owner</th>
            <th className="px-4 py-3 font-medium">Lead Date</th>
            <th className="px-4 py-3 font-medium">HubSpot</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0F0EE]">
          {leads.map((lead, i) => (
            <tr key={lead.id} className={i % 2 === 1 ? "bg-[#FBFBFA]" : undefined}>
              <td className="px-4 py-2.5 whitespace-nowrap font-medium text-[#072929]">
                {lead.firstName} {lead.lastName}
              </td>
              <td className="px-4 py-2.5">
                <CategoryBadge category={lead.category} />
              </td>
              <td className="px-4 py-2.5 text-gray-600">{lead.email ?? "—"}</td>
              <td className="px-4 py-2.5 text-gray-600">{lead.phone ?? "—"}</td>
              <td className="px-4 py-2.5 text-gray-600">{lead.recentLeadSource ?? "—"}</td>
              <td className="px-4 py-2.5 text-gray-600">{lead.contactOwner ?? "—"}</td>
              <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">
                {lead.leadDate ? new Date(lead.leadDate).toLocaleDateString() : "—"}
              </td>
              <td className="px-4 py-2.5">
                <a
                  href={lead.hubspotUrl}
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
  );
}
