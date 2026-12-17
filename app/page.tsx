import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/StatCard";
import { PageHeader } from "@/components/PageHeader";
import { CategoryBarChart } from "@/components/charts/CategoryBarChart";
import { CATEGORY_LABELS } from "@/lib/categoryMap";
import { sourceDbValueToLabel } from "@/lib/sourceLabels";
import type { LeadCategory } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [
    byCategory,
    bySource,
    totalLeads,
    targetLeadsCount,
    altNumbersCount,
    reEngagementCount,
    conversionsCount,
    lastUpload,
  ] = await Promise.all([
    prisma.lead.groupBy({ by: ["category"], _count: { _all: true } }),
    prisma.lead.groupBy({ by: ["recentLeadSource"], _count: { _all: true } }),
    prisma.lead.count(),
    prisma.analysisResult.count(),
    prisma.alternateNumber.count(),
    prisma.vendorReengagement.count(),
    prisma.conversion.count(),
    prisma.uploadSnapshot.findFirst({ orderBy: { uploadDate: "desc" } }),
  ]);

  const categoryData = byCategory.map((row) => ({
    name: CATEGORY_LABELS[row.category as LeadCategory],
    count: row._count._all,
  }));

  const sourceData = bySource
    .map((row) => ({
      name: sourceDbValueToLabel(row.recentLeadSource),
      count: row._count._all,
    }))
    .sort((a, b) => b.count - a.count);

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

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {[
          { label: "Total Leads", value: totalLeads, accent: "#072929" },
          { label: "Target Leads", value: targetLeadsCount, accent: "#B1FA63" },
          { label: "Alternative Numbers", value: altNumbersCount, accent: "#FE7733" },
          { label: "Re-Engagement Opportunities", value: reEngagementCount, accent: "#2F2B3D" },
          { label: "Conversions", value: conversionsCount, accent: "#5f9132" },
        ].map((card, i) => (
          <div
            key={card.label}
            className="animate-dashboard-in transition-transform duration-200 hover:-translate-y-0.5"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <StatCard label={card.label} value={card.value} accent={card.accent} />
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div
          className="animate-dashboard-in rounded-2xl border border-[#E6E6E6] bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
          style={{ animationDelay: "280ms" }}
        >
          <h2 className="text-sm font-semibold text-[#072929] mb-3">Leads by Status</h2>
          <CategoryBarChart data={categoryData} />
        </div>
        <div
          className="animate-dashboard-in rounded-2xl border border-[#E6E6E6] bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
          style={{ animationDelay: "340ms" }}
        >
          <h2 className="text-sm font-semibold text-[#072929] mb-3">Leads by Source</h2>
          <CategoryBarChart data={sourceData} />
        </div>
      </div>

      <div
        className="animate-dashboard-in mt-6 rounded-2xl border border-[#E6E6E6] bg-white p-5 shadow-sm"
        style={{ animationDelay: "400ms" }}
      >
        <h2 className="text-sm font-semibold text-[#072929] mb-3">Leads by Source — breakdown</h2>
        <div className="overflow-hidden rounded-xl border border-[#E6E6E6]">
          <table className="min-w-full text-sm">
            <thead className="bg-[#072929] text-left text-white/80">
              <tr>
                <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider">Source</th>
                <th className="px-5 py-3 font-semibold text-xs uppercase tracking-wider text-right">Lead Count</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EE]">
              {sourceData.map((row) => (
                <tr key={row.name} className="hover:bg-[#F7F9F5] transition-colors">
                  <td className="px-5 py-2.5 font-medium text-[#072929]">{row.name}</td>
                  <td className="px-5 py-2.5 text-right text-gray-600">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
