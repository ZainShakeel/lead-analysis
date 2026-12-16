import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/StatCard";
import { CategoryBarChart } from "@/components/charts/CategoryBarChart";
import { CATEGORY_LABELS } from "@/lib/categoryMap";
import type { LeadCategory } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [byCategory, bySource, totalLeads, targetLeadsCount, altNumbersCount, reEngagementCount, lastUpload] =
    await Promise.all([
      prisma.lead.groupBy({ by: ["category"], _count: { _all: true } }),
      prisma.lead.groupBy({ by: ["recentLeadSource"], _count: { _all: true } }),
      prisma.lead.count(),
      prisma.analysisResult.count(),
      prisma.alternateNumber.count(),
      prisma.vendorReengagement.count(),
      prisma.uploadSnapshot.findFirst({ orderBy: { uploadDate: "desc" } }),
    ]);

  const categoryData = byCategory.map((row) => ({
    name: CATEGORY_LABELS[row.category as LeadCategory],
    count: row._count._all,
  }));

  const sourceData = bySource.map((row) => ({
    name: row.recentLeadSource ?? "Unknown",
    count: row._count._all,
  }));

  return (
    <div className="max-w-6xl mx-auto py-10 px-4">
      <h1 className="text-2xl font-semibold mb-1">Lead Analysis Dashboard</h1>
      <p className="text-sm text-gray-500 mb-6">
        {lastUpload
          ? `Last upload: ${new Date(lastUpload.uploadDate).toLocaleString()} (${lastUpload.newLeadCount} new leads)`
          : "No uploads yet — go to Upload Export to get started."}
      </p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Leads" value={totalLeads} />
        <StatCard label="Target Leads" value={targetLeadsCount} />
        <StatCard label="Alternative Numbers" value={altNumbersCount} />
        <StatCard label="Re-Engagement Opportunities" value={reEngagementCount} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="text-sm font-medium text-gray-700 mb-2">Leads by Category</h2>
          <CategoryBarChart data={categoryData} />
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="text-sm font-medium text-gray-700 mb-2">Leads by Source</h2>
          <CategoryBarChart data={sourceData} />
        </div>
      </div>
    </div>
  );
}
