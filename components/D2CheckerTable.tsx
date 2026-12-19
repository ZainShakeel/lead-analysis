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
// statusChangeDate. Treated as already-ready (0 days) for the "Check
// Status" button, since there's no wait to enforce, but shown distinctly
// in the UI so it's clear the countdown itself couldn't be computed.
function daysRemaining(statusChangeDate: string | null): number | null {
  if (!statusChangeDate) return null;
  const elapsed = Date.now() - new Date(statusChangeDate).getTime();
  const remainingMs = DAY2_MS - elapsed;
  return Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
}

export function D2CheckerTable({ rows: initialRows }: { rows: D2CheckerRow[] }) {
  const [rows, setRows] = useState(initialRows);
  const [checking, setChecking] = useState<string | null>(null);
  const [checkingAll, setCheckingAll] = useState(false);

  const readyIds = useMemo(
    () =>
      rows
        .filter(
          (r) =>
            r.preAnalysisVerdict &&
            !r.d2CheckRequestedAt &&
            !r.d2CheckCompletedAt &&
            (daysRemaining(r.statusChangeDate) ?? 0) <= 0
        )
        .map((r) => r.id),
    [rows]
  );

  async function checkStatus(leadIds: string[]) {
    const res = await fetch("/api/d2-checker", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadIds }),
    });
    const data = await res.json();
    if (data.queued > 0) {
      setRows((prev) =>
        prev.map((r) => (leadIds.includes(r.id) ? { ...r, d2CheckRequestedAt: new Date().toISOString() } : r))
      );
    }
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
        No leads match this filter.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E4E4E4] bg-white overflow-hidden">
      {readyIds.length > 0 && (
        <div className="px-4 py-3 border-b border-[#E4E4E4] flex items-center justify-between">
          <p className="text-sm text-gray-500">
            {readyIds.length} analyzed lead(s) have completed their Day+2 wait and are ready to check.
          </p>
          <button
            onClick={async () => {
              setCheckingAll(true);
              await checkStatus(readyIds);
              setCheckingAll(false);
            }}
            disabled={checkingAll}
            className="rounded-md bg-[#072929] text-white text-xs font-medium px-3 py-1.5 hover:brightness-110 disabled:opacity-50 transition"
          >
            {checkingAll ? "Requesting…" : `Check Status (all ${readyIds.length})`}
          </button>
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
              <th className="px-4 py-2"></th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const remaining = daysRemaining(row.statusChangeDate);
              const dayTwoReady = remaining === null || remaining <= 0;
              const canCheck =
                !!row.preAnalysisVerdict && dayTwoReady && !row.d2CheckRequestedAt && !row.d2CheckCompletedAt;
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
                    {row.d2CheckRequestedAt ? (
                      <span className="inline-flex items-center gap-1.5 text-blue-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
                        Checking…
                      </span>
                    ) : row.d2CheckCompletedAt ? (
                      <span className="font-medium text-[#3C6B10]">Stayed in {CATEGORY_LABELS[row.category]}</span>
                    ) : !row.preAnalysisVerdict ? (
                      <span className="text-gray-300">—</span>
                    ) : remaining === null ? (
                      <span
                        className="text-gray-400"
                        title="Legacy lead with no recorded status-change date — can't compute a Day+2 countdown. Check manually in HubSpot."
                      >
                        Unknown wait — check manually
                      </span>
                    ) : dayTwoReady ? (
                      <span className="font-medium text-[#3C6B10]">D+2 Completed</span>
                    ) : (
                      <span className="text-amber-700">
                        {remaining} Day{remaining === 1 ? "" : "s"} Remaining
                      </span>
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
                    {canCheck && (
                      <button
                        onClick={async () => {
                          setChecking(row.id);
                          await checkStatus([row.id]);
                          setChecking(null);
                        }}
                        disabled={checking === row.id}
                        className="rounded-md bg-[#072929] text-white text-xs font-medium px-3 py-1.5 hover:brightness-110 disabled:opacity-50 transition"
                      >
                        {checking === row.id ? "Requesting…" : "Check Status"}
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
