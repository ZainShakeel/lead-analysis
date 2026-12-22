"use client";

import { useState, useMemo } from "react";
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

const DAY2_MS = 2 * 24 * 60 * 60 * 1000;

// null return means "unknown" — a legacy lead with no recorded
// statusChangeDate. Treated as already-ready (0 days) since there's no
// wait to enforce, but shown distinctly so it's clear the countdown
// itself couldn't be computed.
function daysRemaining(statusChangeDate: string | null): number | null {
  if (!statusChangeDate) return null;
  const elapsed = Date.now() - new Date(statusChangeDate).getTime();
  const remainingMs = DAY2_MS - elapsed;
  return Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
}

// What the operator selects after opening the lead in HubSpot themselves
// and reading its actual current status there — this app never checks
// HubSpot live, so this choice always comes from a human.
type CategoryChecker = "same" | "converted" | null;

export function D2CheckerTable({ rows: initialRows }: { rows: D2CheckerRow[] }) {
  const [checkerChoice, setCheckerChoice] = useState<Record<string, CategoryChecker>>({});
  const [resolving, setResolving] = useState<string | null>(null);
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(new Set());

  const readyCount = useMemo(
    () => initialRows.filter((r) => (daysRemaining(r.statusChangeDate) ?? 0) <= 0 && !resolvedIds.has(r.id)).length,
    [initialRows, resolvedIds]
  );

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
      {readyCount > 0 && (
        <div className="px-4 py-3 border-b border-[#E4E4E4]">
          <p className="text-sm text-gray-500">
            {readyCount} lead(s) have completed their Day+2 wait. Open each in HubSpot, pick what its status is now
            under &quot;Lead Category Checker&quot;, then Transfer or mark it a CF Conversion.
          </p>
        </div>
      )}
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
              const remaining = daysRemaining(row.statusChangeDate);
              const dayTwoReady = remaining === null || remaining <= 0;
              const isResolved = resolvedIds.has(row.id);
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
                    ) : remaining === null ? (
                      <span
                        className="text-gray-400"
                        title="Legacy lead with no recorded status-change date — can't compute a Day+2 countdown."
                      >
                        Unknown wait
                      </span>
                    ) : dayTwoReady ? (
                      <span className="font-medium text-amber-700">D+2 Completed</span>
                    ) : (
                      <span className="text-amber-700">
                        {remaining} Day{remaining === 1 ? "" : "s"} Remaining
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {!isResolved && dayTwoReady ? (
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
                        <option value="same">Still {CATEGORY_LABELS[row.category]}</option>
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
                    {!isResolved && dayTwoReady && choice === "same" && (
                      <button
                        onClick={() => resolve(row.id, false)}
                        disabled={resolving === row.id}
                        className="rounded-md bg-[#072929] text-white text-xs font-medium px-3 py-1.5 hover:brightness-110 disabled:opacity-50 transition"
                      >
                        {resolving === row.id ? "Transferring…" : "Transfer to Re-Engagement"}
                      </button>
                    )}
                    {!isResolved && dayTwoReady && choice === "converted" && (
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
