import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/StatCard";
import { PageHeader } from "@/components/PageHeader";
import { AnalyticsOverview } from "@/components/charts/AnalyticsOverview";
import { SourceBreakdownFilters } from "@/components/SourceBreakdownFilters";
import { CATEGORY_LABELS } from "@/lib/categoryMap";
import { sourceDbValueToLabel } from "@/lib/sourceLabels";
import type { LeadCategory, Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; from?: string; to?: string }>;
}) {
  const params = await searchParams;

  const breakdownWhere: Prisma.LeadWhereInput = {};
  if (params.category && params.category !== "all") {
    breakdownWhere.category = params.category as LeadCategory;
  }
  if (params.from || params.to) {
    breakdownWhere.leadDate = {
      ...(params.from ? { gte: new Date(params.from) } : {}),
      ...(params.to ? { lte: new Date(params.to) } : {}),
    };
  }

  const [
    byCategory,
    bySourceFiltered,
    vendorCategoryRows,
    totalLeads,
    targetLeadsCount,
    altNumbersCount,
    reEngagementCount,
    leadNurturingCount,
    conversionsCount,
    lastUpload,
    leadDateRows,
  ] = await Promise.all([
    prisma.lead.groupBy({ by: ["category"], _count: { _all: true } }),
    prisma.lead.groupBy({ by: ["recentLeadSource"], where: breakdownWhere, _count: { _all: true } }),
    prisma.lead.findMany({
      where: { ...breakdownWhere, vendorCategory: { not: null } },
      select: { vendorCategory: true },
    }),
    prisma.lead.count(),
    prisma.lead.count({ where: { stage: "TargetLeads" } }),
    prisma.lead.count({ where: { stage: "AlternativeNumbers" } }),
    prisma.lead.count({ where: { stage: "ReEngagement" } }),
    prisma.lead.count({ where: { stage: "LeadNurturing" } }),
    prisma.conversion.count(),
    prisma.uploadSnapshot.findFirst({ orderBy: { uploadDate: "desc" } }),
    prisma.lead.findMany({
      where: { leadDate: { not: null } },
      select: { leadDate: true },
      orderBy: { leadDate: "desc" },
      take: 5000,
    }),
  ]);

  const categoryData = byCategory.map((row) => ({
    name: CATEGORY_LABELS[row.category as LeadCategory],
    count: row._count._all,
  }));

  const sourceBreakdownData = bySourceFiltered
    .map((row) => ({
      name: sourceDbValueToLabel(row.recentLeadSource),
      count: row._count._all,
    }))
    .sort((a, b) => b.count - a.count);

  const vendorCategoryCounts = new Map<string, number>();
  for (const row of vendorCategoryRows) {
    const tags = (row.vendorCategory ?? "").split(";").map((t) => t.trim()).filter(Boolean);
    for (const tag of tags) {
      vendorCategoryCounts.set(tag, (vendorCategoryCounts.get(tag) ?? 0) + 1);
    }
  }
  const vendorCategoryData = Array.from(vendorCategoryCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const trendByDay = new Map<string, number>();
  for (const row of leadDateRows) {
    if (!row.leadDate) continue;
    const day = row.leadDate.toISOString().slice(0, 10);
    trendByDay.set(day, (trendByDay.get(day) ?? 0) + 1);
  }
  const trendData = Array.from(trendByDay.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-14)
    .map(([day, count]) => ({
      day: new Date(day).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      count,
    }));

  const funnelData = [
    { label: "Total", value: totalLeads },
    { label: "Flagged", value: targetLeadsCount + altNumbersCount + reEngagementCount },
    { label: "Converted", value: conversionsCount },
  ];

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader
        title="Lead Analysis Dashboard"
        subtitle={
          lastUpload
            ? `Last upload: ${new Date(lastUpload.uploadDate).toLocaleString()} (${lastUpload.newLeadCount} new leads)`
            : "No uploads yet — use Upload Export to get started."
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 items-stretch gap-4 mb-8">
        {[
          { label: "Total Leads", value: totalLeads, accent: "#8FD6FF" },
          { label: "Target Leads", value: targetLeadsCount, accent: "#B1FA63" },
          { label: "Alternative Numbers", value: altNumbersCount, accent: "#FE7733" },
          { label: "Re-Engagement", value: reEngagementCount, accent: "#C9A8FF" },
          { label: "Lead Nurturing", value: leadNurturingCount, accent: "#8F8F8F" },
          { label: "Conversions", value: conversionsCount, accent: "#FFD166" },
        ].map((card, i) => (
          <div
            key={card.label}
            className="animate-dashboard-in h-full transition-transform duration-300 hover:-translate-y-1 hover:scale-[1.02]"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <StatCard label={card.label} value={card.value} accent={card.accent} />
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div
          className="animate-dashboard-in rounded-2xl p-5 shadow-sm transition-shadow hover:shadow-md"
          style={{
            animationDelay: "280ms",
            background: "linear-gradient(180deg, #FAFBF7 0%, #F3F6EE 100%)",
            border: "1px solid #E3EEDA",
          }}
        >
          <h2 className="text-sm font-semibold text-[#072929] mb-4">Leads by Status</h2>
          <div className="space-y-3">
            {(() => {
              const max = Math.max(1, ...categoryData.map((c) => c.count));
              const colors = ["#072929", "#B1FA63", "#FE7733", "#2F2B3D", "#5f9132", "#9abf14"];
              return categoryData.map((row, i) => (
                <div key={row.name} className="flex items-center gap-3">
                  <span className="w-24 shrink-0 text-xs font-medium text-[#072929]/80">{row.name}</span>
                  <div className="flex-1 h-3 rounded-full bg-white border border-[#E3EEDA] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${(row.count / max) * 100}%`,
                        backgroundColor: colors[i % colors.length],
                      }}
                    />
                  </div>
                  <span className="w-12 text-right text-sm font-semibold text-[#072929]">{row.count}</span>
                </div>
              ));
            })()}
          </div>
        </div>
        <div
          className="animate-dashboard-in rounded-2xl border border-[#E6E6E6] bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
          style={{ animationDelay: "340ms" }}
        >
          <h2 className="text-sm font-semibold text-[#072929] mb-3">Analytics Overview</h2>
          <AnalyticsOverview statusSplit={categoryData} trend={trendData} funnel={funnelData} />
        </div>
      </div>

      <div
        className="animate-dashboard-in mt-6 mb-4"
        style={{ animationDelay: "400ms" }}
      >
        <SourceBreakdownFilters
          currentCategory={params.category ?? "all"}
          currentFrom={params.from ?? ""}
          currentTo={params.to ?? ""}
        />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div
          className="animate-dashboard-in rounded-2xl bg-[#072929] p-5 shadow-sm"
          style={{ animationDelay: "420ms" }}
        >
          <h2 className="text-sm font-semibold text-white mb-4">Recent Lead Source</h2>
          <div className="overflow-hidden rounded-xl">
            <table className="min-w-full text-sm">
              <thead className="text-left text-[#B1FA63]/90 border-b border-white/10">
                <tr>
                  <th className="px-4 py-2.5 font-semibold text-xs uppercase tracking-wider">Source</th>
                  <th className="px-4 py-2.5 font-semibold text-xs uppercase tracking-wider text-right">Lead Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {sourceBreakdownData.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-4 py-6 text-center text-white/60">
                      No leads match this filter.
                    </td>
                  </tr>
                ) : (
                  sourceBreakdownData.map((row) => (
                    <tr key={row.name} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-white">{row.name}</td>
                      <td className="px-4 py-2.5 text-right text-white/70">{row.count}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div
          className="animate-dashboard-in rounded-2xl bg-white border-2 border-[#B1FA63] p-5 shadow-sm"
          style={{ animationDelay: "460ms" }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#072929]">Vendor Category</h2>
            <span className="text-[11px] text-gray-400">HubSpot &quot;Category&quot;</span>
          </div>
          <div className="overflow-hidden rounded-xl">
            <table className="min-w-full text-sm">
              <thead className="text-left text-[#5f9132] border-b-2 border-[#B1FA63]/40">
                <tr>
                  <th className="px-4 py-2.5 font-semibold text-xs uppercase tracking-wider">Category</th>
                  <th className="px-4 py-2.5 font-semibold text-xs uppercase tracking-wider text-right">Lead Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F0EE]">
                {vendorCategoryData.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-4 py-6 text-center text-gray-500">
                      No vendor-category data yet. Make sure daily exports include the &quot;Category&quot; column.
                    </td>
                  </tr>
                ) : (
                  vendorCategoryData.map((row) => (
                    <tr key={row.name} className="hover:bg-[#F7F9F5] transition-colors">
                      <td className="px-4 py-2.5 font-medium text-[#072929]">{row.name}</td>
                      <td className="px-4 py-2.5 text-right text-gray-600">{row.count}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
