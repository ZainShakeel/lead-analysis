import { Badge } from "@/components/Badge";
import { IconExternalLink } from "@/components/icons";

export type LeadNurturingRow = {
  id: string;
  leadDate: string | null;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  hubspotUrl: string;
  reason: "dnc" | "not-found";
  originalNumber: string | null;
  alternateNumber: string | null;
};

export function LeadNurturingTable({ rows }: { rows: LeadNurturingRow[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[#E6E6E6] bg-white shadow-md shadow-[#072929]/[0.04]">
      <table className="min-w-full text-sm">
        <thead className="bg-[#072929] text-left text-white/80">
          <tr>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Lead Date</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Full Name</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Email</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Phone Number</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Reason</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Original Number</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Alternate Number</th>
            <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">HubSpot</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0F0EE]">
          {rows.map((r) => (
            <tr
              key={r.id}
              className="border-l-[3px] border-l-transparent hover:border-l-[#B1FA63] hover:bg-[#F7F9F5] transition-colors"
            >
              <td className="px-5 py-3 text-gray-600 whitespace-nowrap">
                {r.leadDate ? new Date(r.leadDate).toLocaleDateString() : "—"}
              </td>
              <td className="px-5 py-3 font-semibold text-[#072929] whitespace-nowrap">
                {r.firstName} {r.lastName}
              </td>
              <td className="px-5 py-3 text-gray-600">{r.email ?? "—"}</td>
              <td className="px-5 py-3 text-gray-600">{r.phone ?? "—"}</td>
              <td className="px-5 py-3">
                {r.reason === "dnc" ? (
                  <Badge tone="danger" title="Do Not Call — DNC registry listed">
                    DNC
                  </Badge>
                ) : (
                  <Badge tone="neutral" title="No Found Alternate">
                    NFA
                  </Badge>
                )}
              </td>
              <td className="px-5 py-3 text-gray-600">{r.originalNumber ?? "—"}</td>
              <td className="px-5 py-3 text-gray-600">{r.alternateNumber ?? "—"}</td>
              <td className="px-5 py-3">
                <a
                  href={r.hubspotUrl}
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
