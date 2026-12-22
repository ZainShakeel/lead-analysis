"use client";

import { useState } from "react";
import { CATEGORY_LABELS } from "@/lib/categoryMap";
import { IconExternalLink } from "@/components/icons";
import type { LeadCategory } from "@prisma/client";

export interface D2CheckerRow {
  id: string;
  firstName: string | null;
  lastName: string | null;
  category: LeadCategory;
  hubspotUrl: string;
  statusChangeDate: string | null;
  preAnalysisVerdict: "ReApproach" | "NoSignal" | null;
  preAnalysisNote: string | null;
  preAnalysisSuggestedVendor: string | null;
  d2CheckRequestedAt: string | null;
  d2CheckCompletedAt: string | null;
}

// What the operator selects after opening the lead in HubSpot themselves
// and reading its actual current status there — this app never checks
// HubSpot live, so this choice always comes from a human.
type CategoryChecker = "same" | "converted" | null;

export function D2CheckerTable({ rows: initialRows }: { rows: D2CheckerRow[] }) {
  // Day+2 wait is marked done by the operator clicking a button, not by a
  // date calculation — a lead only shows the Lead Category Checker once
  // its own "D+2 Completed" has been clicked.
  const [waitOverIds, setWaitOverIds] = useState<Set<string>>(new Set());
  const [checkerChoice, setCheckerChoice] = useState<Record<string, CategoryChecker>>({});
  const [resolving, setResolving] = useState<string | null>(null);
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(new Set());

  async function resolve(leadId: string, convertedByCF: boolean) {
    setResolving(leadId);
    try {
      const res = await fetch("/api/d2-checker", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, convertedByCF }),
      });
      if (res.ok) {
        setResolvedIds((prev) => new Set(prev).add(leadId));
      }
    } finally {
      setResolving(null);
    }
  }

  if (initialRows.length === 0) {
    return (
      <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
        No leads match this filter.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E4E4E4] bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E4E4E4]">
        <p className="text-sm text-gray-500">
          After the Day+2 wait is over, click &quot;D+2 Completed&quot; once you&apos;ve actually checked — this does
          not happen on its own. Then open the lead in HubSpot, and either confirm it&apos;s still in its original
          category (Transfer to Re-Engagement) or that it&apos;s already Opportunity/Recon (CF Conversion).
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-400 border-b border-[#E4E4E4]">
              <th className="px-4 py-2 font-medium">Lead</th>
              <th className="px-4 py-2 font-medium">Category</th>
              <th className="px-4 py-2 font-medium">Status Change Date</th>
              <th className="px-4 py-2 font-medium">Day-0 Analysis</th>
              <th className="px-4 py-2 font-medium">Day+2 Status</th>
              <th className="px-4 py-2 font-medium">Lead Category Checker</th>
              <th className="px-4 py-2"></th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {initialRows.map((row) => {
              const isResolved = resolvedIds.has(row.id);
              const waitOver = waitOverIds.has(row.id);
              const choice = checkerChoice[row.id] ?? null;

              return (
                <tr key={row.id} className="border-b border-[#F0F0F0] last:border-0">
                  <td className="px-4 py-3 font-medium text-[#072929] whitespace-nowrap">
                    {row.firstName} {row.lastName ?? ""}
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{CATEGORY_LABELS[row.category]}</td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {row.statusChangeDate
                      ? new Date(row.statusChangeDate).toLocaleDateString(undefined, { dateStyle: "medium" })
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {row.preAnalysisVerdict === "ReApproach" ? (
                      <span
                        className="font-medium text-[#3C6B10]"
                        title={
                          [row.preAnalysisSuggestedVendor && `Vendor: ${row.preAnalysisSuggestedVendor}`, row.preAnalysisNote]
                            .filter(Boolean)
                            .join(" — ") || undefined
                        }
                      >
                        Re-approach possible
                        {row.preAnalysisSuggestedVendor ? ` — ${row.preAnalysisSuggestedVendor}` : ""}
                      </span>
                    ) : row.preAnalysisVerdict === "NoSignal" ? (
                      <span className="text-gray-500">No re-approach signal</span>
                    ) : (
                      <span className="text-gray-400">Not yet analyzed</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {isResolved ? (
                      <span className="font-medium text-[#3C6B10]">Resolved</span>
                    ) : waitOver ? (
                      <span className="font-medium text-[#3C6B10]">D+2 Completed</span>
                    ) : (
                      <button
                        onClick={() => setWaitOverIds((prev) => new Set(prev).add(row.id))}
                        className="rounded-md border border-[#D8D8D8] text-[#072929] text-xs font-medium px-3 py-1.5 hover:bg-[#F7F9F5] transition"
                      >
                        Mark D+2 Completed
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {!isResolved && waitOver ? (
                      <select
                        value={choice ?? ""}
                        onChange={(e) =>
                          setCheckerChoice((prev) => ({
                            ...prev,
                            [row.id]: (e.target.value || null) as CategoryChecker,
                          }))
                        }
                        className="rounded-md border border-[#D8D8D8] bg-white px-2 py-1.5 text-xs text-[#072929] focus:outline-none focus:ring-1 focus:ring-[#5F9132]"
                      >
                        <option value="">Select after checking HubSpot…</option>
                        <option value="same">{CATEGORY_LABELS[row.category]}</option>
                        <option value="converted">Converted (Opportunity/Recon)</option>
                      </select>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={row.hubspotUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#072929] font-medium hover:text-[#5f9132] whitespace-nowrap"
                    >
                      Open <IconExternalLink width={14} height={14} />
                    </a>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {!isResolved && waitOver && choice === "same" && row.preAnalysisVerdict === "ReApproach" && (
                      <button
                        onClick={() => resolve(row.id, false)}
                        disabled={resolving === row.id}
                        className="rounded-md bg-[#072929] text-white text-xs font-medium px-3 py-1.5 hover:brightness-110 disabled:opacity-50 transition"
                      >
                        {resolving === row.id ? "Transferring…" : "Transfer to Re-Engagement"}
                      </button>
                    )}
                    {!isResolved && waitOver && choice === "same" && row.preAnalysisVerdict !== "ReApproach" && (
                      <button
                        onClick={() => resolve(row.id, false)}
                        disabled={resolving === row.id}
                        title="No re-approach signal was found — this closes the lead out instead of sending it to Re-Engagement."
                        className="rounded-md border border-[#D8D8D8] text-[#072929] text-xs font-medium px-3 py-1.5 hover:bg-[#F7F9F5] disabled:opacity-50 transition"
                      >
                        {resolving === row.id ? "Marking…" : "Mark Resolved — No Signal"}
                      </button>
                    )}
                    {!isResolved && waitOver && choice === "converted" && (
                      <button
                        onClick={() => resolve(row.id, true)}
                        disabled={resolving === row.id}
                        className="rounded-md bg-[#5F9132] text-white text-xs font-medium px-3 py-1.5 hover:brightness-110 disabled:opacity-50 transition"
                      >
                        {resolving === row.id ? "Marking…" : "CF Conversion"}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
