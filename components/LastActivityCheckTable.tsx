"use client";

import { useState } from "react";
import { Badge } from "@/components/Badge";
import { IconExternalLink } from "@/components/icons";
import { useRowSelection } from "@/components/useRowSelection";

export type LastActivityRow = {
  id: string;
  source: string;
  name: string;
  hubspotUrl: string;
  pushRequestedAt: string | null;
  activityCheckedAt: string | null;
  hasActivitySincePush: boolean | null;
};

function StatusBadge({ row }: { row: LastActivityRow }) {
  if (!row.activityCheckedAt) return <Badge tone="neutral">Not checked yet</Badge>;
  if (row.hasActivitySincePush) return <Badge tone="success">Activity Done</Badge>;
  return <Badge tone="warning">No Activity</Badge>;
}

// "Request Check" does not call HubSpot itself — the deployed app has no
// live HubSpot API access (by design, see LastActivity.tsx). It copies the
// selected HubSpot links to the clipboard so the user can hand that exact
// list to the Claude Code session to batch-check and write back
// activityCheckedAt/hasActivitySincePush. Every row with activityCheckedAt
// === null is already implicitly "pending" — this is just a way to request
// a specific subset be checked next, instead of "all of them, eventually."
export function LastActivityCheckTable({ rows }: { rows: LastActivityRow[] }) {
  const allIds = rows.map((r) => r.id);
  const { selected, selectedIds, allSelected, toggleOne, toggleAll, clear } = useRowSelection(allIds);
  const [copied, setCopied] = useState(false);

  async function handleRequestCheck() {
    const links = rows.filter((r) => selectedIds.includes(r.id)).map((r) => r.hubspotUrl);
    await navigator.clipboard.writeText(links.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      {selectedIds.length > 0 && (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-[#B1FA63] bg-[#F6FDEC] px-4 py-2.5">
          <span className="text-sm font-medium text-[#072929]">{selectedIds.length} selected</span>
          <div className="flex items-center gap-2">
            {copied && <span className="text-xs text-[#5f9132]">Links copied</span>}
            <button
              onClick={handleRequestCheck}
              className="rounded-md bg-[#072929] text-white text-xs font-medium px-3 py-1.5 hover:bg-[#10292D] transition"
            >
              Request Check ({selectedIds.length})
            </button>
            <button
              onClick={clear}
              className="rounded-md border border-[#E0E0E0] text-[#072929] text-xs font-medium px-3 py-1.5 hover:bg-white transition"
            >
              Clear
            </button>
          </div>
        </div>
      )}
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
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Pushed On</th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Checked On</th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">Status</th>
              <th className="px-5 py-3.5 font-semibold text-xs uppercase tracking-wider">HubSpot</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0EE]">
            {rows.map((r) => (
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
                <td className="px-5 py-3 font-semibold text-[#072929] whitespace-nowrap">{r.name || "—"}</td>
                <td className="px-5 py-3 text-gray-600 whitespace-nowrap">
                  {r.pushRequestedAt ? new Date(r.pushRequestedAt).toLocaleDateString() : "—"}
                </td>
                <td className="px-5 py-3 text-gray-600 whitespace-nowrap">
                  {r.activityCheckedAt ? new Date(r.activityCheckedAt).toLocaleDateString() : "—"}
                </td>
                <td className="px-5 py-3">
                  <StatusBadge row={r} />
                </td>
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
    </>
  );
}
