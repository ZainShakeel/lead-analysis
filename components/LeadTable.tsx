import type { Lead } from "@prisma/client";
import { CategoryBadge } from "@/components/Badge";
import { IconExternalLink } from "@/components/icons";

// Lean 7-column view used by the 6 base category tabs (NI, NQL, Unresponsive,
// Sent to QA, QA On Hold, Unapproved). The 3 derived tabs (Target Leads,
// Alternative Numbers, Re-Engagement) render their own tables with
// analysis-specific columns instead of this one.
export function LeadTable({ leads }: { leads: Lead[] }) {
  if (leads.length === 0) {
    return (
      <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
        No leads in this view.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-[#E6E6E6] bg-white shadow-md shadow-[#072929]/[0.04]">
      <table className="min-w-full text-sm">
        <thead className="bg-[#072929] text-left text-white/80">
          <tr>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Lead Date</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Full Name</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">HubSpot Link</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Email</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Phone Number</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Contact Owner</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Category</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0F0EE]">
          {leads.map((lead) => (
            <tr
              key={lead.id}
              className="group border-l-[3px] border-l-transparent hover:border-l-[#B1FA63] hover:bg-[#F7F9F5] transition-colors"
            >
              <td className="px-5 py-3.5 text-gray-600 whitespace-nowrap">
                {lead.leadDate ? new Date(lead.leadDate).toLocaleDateString() : "—"}
              </td>
              <td className="px-5 py-3.5 whitespace-nowrap font-semibold text-[#072929]">
                {lead.firstName} {lead.lastName}
              </td>
              <td className="px-5 py-3.5">
                <a
                  href={lead.hubspotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#072929] font-medium hover:text-[#5f9132] whitespace-nowrap"
                >
                  Open <IconExternalLink width={14} height={14} />
                </a>
              </td>
              <td className="px-5 py-3.5 text-gray-600">{lead.email ?? "—"}</td>
              <td className="px-5 py-3.5 text-gray-600">{lead.phone ?? "—"}</td>
              <td className="px-5 py-3.5 text-gray-600">{lead.contactOwner ?? "—"}</td>
              <td className="px-5 py-3.5">
                <CategoryBadge category={lead.category} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
