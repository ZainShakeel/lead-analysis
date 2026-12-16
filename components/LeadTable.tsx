import type { Lead } from "@prisma/client";

export function LeadTable({ leads }: { leads: Lead[] }) {
  if (leads.length === 0) {
    return <p className="text-sm text-gray-500 py-8 text-center">No leads in this view.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-md border border-gray-200">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-left text-gray-600">
          <tr>
            <th className="px-3 py-2">Name</th>
            <th className="px-3 py-2">Email</th>
            <th className="px-3 py-2">Phone</th>
            <th className="px-3 py-2">Source</th>
            <th className="px-3 py-2">Owner</th>
            <th className="px-3 py-2">Lead Date</th>
            <th className="px-3 py-2">HubSpot</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {leads.map((lead) => (
            <tr key={lead.id}>
              <td className="px-3 py-2">
                {lead.firstName} {lead.lastName}
              </td>
              <td className="px-3 py-2">{lead.email ?? "—"}</td>
              <td className="px-3 py-2">{lead.phone ?? "—"}</td>
              <td className="px-3 py-2">{lead.recentLeadSource ?? "—"}</td>
              <td className="px-3 py-2">{lead.contactOwner ?? "—"}</td>
              <td className="px-3 py-2">
                {lead.leadDate ? new Date(lead.leadDate).toLocaleDateString() : "—"}
              </td>
              <td className="px-3 py-2">
                <a
                  href={lead.hubspotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Open
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
