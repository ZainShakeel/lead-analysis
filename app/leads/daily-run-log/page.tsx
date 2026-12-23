import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { CATEGORY_LABELS } from "@/lib/categoryMap";
import type { LeadCategory } from "@prisma/client";

export const dynamic = "force-dynamic";

function StatPill({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-[#E6E6E6] bg-[#F7F9F5] px-3 py-2 text-center">
      <p className="text-lg font-bold text-[#072929]">{value}</p>
      <p className="text-[11px] text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}

export default async function DailyRunLogPage() {
  const runs = await prisma.uploadSnapshot.findMany({
    orderBy: { uploadDate: "desc" },
    take: 60,
  });

  // Stage counts reflect the real, current state of each lead — correct
  // whether a lead was moved via the Upload page's per-category Analyze
  // button or analyzed directly (e.g. in a Claude Code session), unlike the
  // old AnalysisJob-only view which only ever saw the first kind.
  const stageGroups = await prisma.lead.groupBy({
    by: ["uploadSnapshotId", "stage"],
    where: { uploadSnapshotId: { in: runs.map((r) => r.id) } },
    _count: { _all: true },
  });
  const stageCountsByRun = new Map<string, Record<string, number>>();
  for (const g of stageGroups) {
    if (!g.uploadSnapshotId) continue;
    const forRun = stageCountsByRun.get(g.uploadSnapshotId) ?? {};
    forRun[g.stage] = g._count._all;
    stageCountsByRun.set(g.uploadSnapshotId, forRun);
  }

  return (
    <div className="max-w-5xl mx-auto py-8 px-6 md:px-10">
      <PageHeader
        title="Daily Run Log"
        subtitle="Every HubSpot export upload — how many leads came in, their category split, and where the analysis pass sent them."
      />

      {runs.length === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          No runs yet — use Upload Export to get started.
        </div>
      ) : (
        <div className="space-y-4">
          {runs.map((run) => {
            const breakdown = (run.categoryBreakdown as Record<string, number> | null) ?? null;
            const stages = stageCountsByRun.get(run.id) ?? {};
            const stillInBase = stages["Base"] ?? 0;
            const movedOut =
              (stages["TargetLeads"] ?? 0) +
              (stages["AlternativeNumbers"] ?? 0) +
              (stages["ReEngagement"] ?? 0) +
              (stages["LeadNurturing"] ?? 0) +
              (stages["Resolved"] ?? 0) +
              (stages["ConvertedByCF"] ?? 0);
            const hasActivity = run.newLeadCount > 0;
            const fullyAnalyzed = hasActivity && stillInBase === 0 && movedOut > 0;
            const partiallyAnalyzed = hasActivity && movedOut > 0 && stillInBase > 0;

            return (
              <div key={run.id} className="rounded-xl border border-[#E6E6E6] bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <p className="text-sm font-semibold text-[#072929]">
                      {new Date(run.uploadDate).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {run.fileName ?? "Unnamed export"} — {run.rawRowCount} rows read,{" "}
                      <span className="font-medium text-[#072929]">{run.newLeadCount} new lead(s)</span> added.
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      fullyAnalyzed
                        ? "bg-[#EAF7DC] text-[#5f9132]"
                        : partiallyAnalyzed
                          ? "bg-[#E3F0FF] text-[#2563EB]"
                          : hasActivity
                            ? "bg-[#FFF3E0] text-[#B45309]"
                            : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {fullyAnalyzed
                      ? "Analyzed"
                      : partiallyAnalyzed
                        ? "Analysis in progress"
                        : hasActivity
                          ? "Analysis pending"
                          : "No new leads"}
                  </span>
                </div>

                {breakdown && Object.keys(breakdown).length > 0 && (
                  <div className="mt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-2">
                      New leads by category
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(breakdown).map(([category, count]) => (
                        <span
                          key={category}
                          className="rounded-md bg-[#072929]/5 px-2.5 py-1 text-xs font-medium text-[#072929]"
                        >
                          {CATEGORY_LABELS[category as LeadCategory] ?? category}: {count}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {movedOut > 0 && (
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <StatPill label="Target Leads" value={stages["TargetLeads"] ?? 0} />
                    <StatPill label="Alternative Numbers" value={stages["AlternativeNumbers"] ?? 0} />
                    <StatPill label="Re-Engagement" value={stages["ReEngagement"] ?? 0} />
                    <StatPill label="Lead Nurturing" value={stages["LeadNurturing"] ?? 0} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
