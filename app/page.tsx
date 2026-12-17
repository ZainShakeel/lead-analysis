import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/StatCard";
import { PageHeader } from "@/components/PageHeader";
import { CategoryBarChart } from "@/components/charts/CategoryBarChart";
import { CATEGORY_LABELS } from "@/lib/categoryMap";
import { sourceDbValueToLabel } from "@/lib/sourceLabels";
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
    name: sourceDbValueToLabel(row.recentLeadSource),
    count: row._count._all,
  }));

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

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Leads" value={totalLeads} accent="#072929" />
        <StatCard label="Target Leads" value={targetLeadsCount} accent="#B1FA63" />
        <StatCard label="Alternative Numbers" value={altNumbersCount} accent="#FE7733" />
        <StatCard label="Re-Engagement Opportunities" value={reEngagementCount} accent="#2F2B3D" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#E6E6E6] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-[#072929] mb-3">Leads by Category</h2>
          <CategoryBarChart data={categoryData} />
        </div>
        <div className="rounded-2xl border border-[#E6E6E6] bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-[#072929] mb-3">Leads by Source</h2>
          <CategoryBarChart data={sourceData} />
        </div>
      </div>
    </div>
  );
}
