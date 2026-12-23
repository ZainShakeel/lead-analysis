"use client";

import { IconExternalLink } from "@/components/icons";
import { PushStatus } from "@/components/PushStatus";
import { EditableNote } from "@/components/EditableNote";
import { ExpandableNote } from "@/components/ExpandableNote";
import { BulkPushBar } from "@/components/BulkPushBar";
import { useRowSelection } from "@/components/useRowSelection";
import { LastActivity } from "@/components/LastActivity";

export type VendorReengagementRow = {
  id: string;
  originalVendorReason: string;
  suggestedVendor: string | null;
  employeeCount: string | null;
  painPoints: string | null;
  remark: string;
  notePushed: boolean;
  pushRequestedAt: string | null;
  hasActivitySincePush: boolean | null;
  lead: { firstName: string | null; lastName: string | null; category: string; hubspotUrl: string };
};

export function ReEngagementTable({ rows }: { rows: VendorReengagementRow[] }) {
  const allIds = rows.map((r) => r.id);
  const pushableIds = rows.filter((r) => !r.notePushed && !r.pushRequestedAt).map((r) => r.id);
  const { selectedIds, allSelected, toggleOne, toggleAll, clear, selected } = useRowSelection(allIds);

  return (
    <>
      <BulkPushBar
        selectedIds={selectedIds}
        pushableIds={pushableIds}
        bulkPushEndpoint="/api/vendor-reengagement/push-bulk"
        onDone={clear}
      />
      <div className="overflow-x-auto rounded-xl border border-[#E6E6E6] bg-white shadow-md shadow-[#072929]/[0.04]">
        <table className="min-w-full text-sm">
          <thead className="bg-[#072929] text-left text-white/80">
            <tr>
              <th className="px-5 py-3.5 w-10">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  disabled={allIds.length === 0}
                  className="h-4 w-4 rounded accent-[#B1FA63]"
                />
              </th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Name</th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Original Status</th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Original Vendor / Reason</th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Suggested Vendor</th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Employee Count</th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Pain Points</th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Remark</th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Note Pushed</th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Last Activity</th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">HubSpot</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0EE]">
            {rows.map((r) => {
              return (
                <tr
                  key={r.id}
                  className="border-l-[3px] border-l-transparent hover:border-l-[#B1FA63] hover:bg-[#F7F9F5] transition-colors"
                >
                  <td className="px-5 py-3">
                    <input
                      type="checkbox"
                      checked={selected.has(r.id)}
                      onChange={() => toggleOne(r.id)}
                      className="h-4 w-4 rounded accent-[#072929]"
                    />
                  </td>
                  <td className="px-5 py-3 font-semibold text-[#072929] whitespace-nowrap">
                    {r.lead.firstName} {r.lead.lastName}
                  </td>
                  <td className="px-5 py-3 text-gray-600">{r.lead.category}</td>
                  <td className="px-5 py-3 text-gray-600">
                    <ExpandableNote text={r.originalVendorReason} />
                  </td>
                  <td className="px-5 py-3 font-semibold text-[#072929]">{r.suggestedVendor ?? "—"}</td>
                  <td className="px-5 py-3 text-gray-600">{r.employeeCount ?? "—"}</td>
                  <td className="px-5 py-3 text-gray-600">
                    {r.painPoints ? <ExpandableNote text={r.painPoints} /> : "—"}
                  </td>
                  <td className="px-5 py-3">
                    <EditableNote value={r.remark} endpoint={`/api/vendor-reengagement/${r.id}`} field="remark" />
                  </td>
                  <td className="px-5 py-3">
                    <PushStatus
                      notePushed={r.notePushed}
                      pushRequestedAt={r.pushRequestedAt}
                      pushEndpoint={`/api/vendor-reengagement/${r.id}/push`}
                    />
                  </td>
                  <td className="px-5 py-3">
                    <LastActivity
                      notePushed={r.notePushed}
                      pushRequestedAt={r.pushRequestedAt}
                      hasActivitySincePush={r.hasActivitySincePush}
                    />
                  </td>
                  <td className="px-5 py-3">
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
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
