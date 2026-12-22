import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { LastActivityCheckTable, type LastActivityRow } from "@/components/LastActivityCheckTable";
import { SOURCE_LABEL_TO_DB_VALUE, type SourceOption } from "@/lib/sourceLabels";
import { getVendorCategoryOptions } from "@/lib/vendorCategoryOptions";
import { DerivedTabFilters } from "@/components/DerivedTabFilters";
import { SearchBar } from "@/components/SearchBar";
import { buildLeadSearchWhere } from "@/lib/leadQuery";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

type SourceTab = "target-leads" | "alternative-numbers" | "re-engagement";

const TAB_LABELS: Record<SourceTab, string> = {
  "target-leads": "Target Leads",
  "alternative-numbers": "Alternative Numbers",
  "re-engagement": "Re-Engagement",
};

export default async function LastActivityCheckPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; status?: string; team?: string; category?: string; q?: string }>;
}) {
  const { tab, status, team, category, q } = await searchParams;
  const activeTab: SourceTab =
    tab === "alternative-numbers" || tab === "re-engagement" ? tab : "target-leads";
  const statusFilter: "all" | "checked" | "unchecked" | "done" | "no-activity" =
    status === "checked" || status === "unchecked" || status === "done" || status === "no-activity"
      ? status
      : "all";

  const leadWhere: Prisma.LeadWhereInput = { ...buildLeadSearchWhere(q) };
  if (team) {
    leadWhere.recentLeadSource = SOURCE_LABEL_TO_DB_VALUE[team as SourceOption] ?? team;
  }
  if (category) {
    leadWhere.vendorCategory = { contains: category, mode: "insensitive" };
  }

  // Only pushed leads are eligible for an activity check — nothing was
  // written to HubSpot for a lead that was never pushed, so there's nothing
  // to check activity against.
  const pushedOnly = { notePushed: true } as const;
  const statusWhere: Record<string, unknown> =
    statusFilter === "checked"
      ? { activityCheckedAt: { not: null } }
      : statusFilter === "unchecked"
        ? { activityCheckedAt: null }
        : statusFilter === "done"
          ? { hasActivitySincePush: true }
          : statusFilter === "no-activity"
            ? { hasActivitySincePush: false }
            : {};

  const categoryOptions = await getVendorCategoryOptions();

  let rows: LastActivityRow[] = [];
  let totalCount = 0;
  let pendingCount = 0;

  if (activeTab === "target-leads") {
    const where: Prisma.AnalysisResultWhereInput = {
      ...pushedOnly,
      ...statusWhere,
      ...(team || category || q ? { lead: leadWhere } : {}),
    };
    const [results, pending] = await Promise.all([
      prisma.analysisResult.findMany({
        where,
        include: { lead: true },
        orderBy: { pushRequestedAt: "desc" },
        take: 500,
      }),
      prisma.analysisResult.count({
        where: { ...pushedOnly, activityCheckedAt: null, ...(team || category || q ? { lead: leadWhere } : {}) },
      }),
    ]);
    totalCount = results.length;
    pendingCount = pending;
    rows = results.map((r) => ({
      id: r.id,
      source: "Target Leads",
      name: `${r.lead.firstName ?? ""} ${r.lead.lastName ?? ""}`.trim(),
      hubspotUrl: r.lead.hubspotUrl,
      pushRequestedAt: r.pushRequestedAt ? r.pushRequestedAt.toISOString() : null,
      activityCheckedAt: r.activityCheckedAt ? r.activityCheckedAt.toISOString() : null,
      hasActivitySincePush: r.hasActivitySincePush,
    }));
  } else if (activeTab === "alternative-numbers") {
    const where: Prisma.AlternateNumberWhereInput = {
      ...pushedOnly,
      ...statusWhere,
      ...(team || category || q ? { lead: leadWhere } : {}),
    };
    const [results, pending] = await Promise.all([
      prisma.alternateNumber.findMany({
        where,
        include: { lead: true },
        orderBy: { pushRequestedAt: "desc" },
        take: 500,
      }),
      prisma.alternateNumber.count({
        where: { ...pushedOnly, activityCheckedAt: null, ...(team || category || q ? { lead: leadWhere } : {}) },
      }),
    ]);
    totalCount = results.length;
    pendingCount = pending;
    rows = results.map((r) => ({
      id: r.id,
      source: "Alternative Numbers",
      name: `${r.lead.firstName ?? ""} ${r.lead.lastName ?? ""}`.trim(),
      hubspotUrl: r.lead.hubspotUrl,
      pushRequestedAt: r.pushRequestedAt ? r.pushRequestedAt.toISOString() : null,
      activityCheckedAt: r.activityCheckedAt ? r.activityCheckedAt.toISOString() : null,
      hasActivitySincePush: r.hasActivitySincePush,
    }));
  } else {
    const where: Prisma.VendorReengagementWhereInput = {
      ...pushedOnly,
      ...statusWhere,
      ...(team || category || q ? { lead: leadWhere } : {}),
    };
    const [results, pending] = await Promise.all([
      prisma.vendorReengagement.findMany({
        where,
        include: { lead: true },
        orderBy: { pushRequestedAt: "desc" },
        take: 500,
      }),
      prisma.vendorReengagement.count({
        where: { ...pushedOnly, activityCheckedAt: null, ...(team || category || q ? { lead: leadWhere } : {}) },
      }),
    ]);
    totalCount = results.length;
    pendingCount = pending;
    rows = results.map((r) => ({
      id: r.id,
      source: "Re-Engagement",
      name: `${r.lead.firstName ?? ""} ${r.lead.lastName ?? ""}`.trim(),
      hubspotUrl: r.lead.hubspotUrl,
      pushRequestedAt: r.pushRequestedAt ? r.pushRequestedAt.toISOString() : null,
      activityCheckedAt: r.activityCheckedAt ? r.activityCheckedAt.toISOString() : null,
      hasActivitySincePush: r.hasActivitySincePush,
    }));
  }

  const tabHref = (t: SourceTab) =>
    `/leads/last-activity-check?${new URLSearchParams({ tab: t, ...(q ? { q } : {}) }).toString()}`;

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader
        title="Last Activity Check"
        subtitle="Pushed leads across Target Leads, Alternative Numbers and Re-Engagement — whether HubSpot shows any activity since the note was pushed. Checks are run manually in batch from the Claude Code session, not live."
      />

      <div className="flex gap-2 mb-5 border-b border-[#E6E6E6]">
        {(Object.keys(TAB_LABELS) as SourceTab[]).map((t) => (
          <a
            key={t}
            href={tabHref(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              activeTab === t
                ? "border-[#B1FA63] text-[#072929]"
                : "border-transparent text-gray-500 hover:text-[#072929]"
            }`}
          >
            {TAB_LABELS[t]}
          </a>
        ))}
      </div>

      <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
        <div className="flex items-center flex-wrap gap-3">
          <StatusFilter current={statusFilter} tab={activeTab} team={team} category={category} q={q} />
          <DerivedTabFilters categoryOptions={categoryOptions} />
          <SearchBar />
        </div>
        <div className="rounded-lg border border-[#B1FA63] bg-[#F6FDEC] px-3 py-1.5 text-xs font-medium text-[#072929]">
          {pendingCount} pending check{pendingCount === 1 ? "" : "s"} on this tab
        </div>
      </div>

      {totalCount === 0 ? (
        <div className="rounded-xl border border-[#E6E6E6] bg-white py-16 text-center text-sm text-gray-500">
          No pushed leads match this filter.
        </div>
      ) : (
        <LastActivityCheckTable rows={rows} />
      )}
    </div>
  );
}

function StatusFilter({
  current,
  tab,
  team,
  category,
  q,
}: {
  current: string;
  tab: SourceTab;
  team?: string;
  category?: string;
  q?: string;
}) {
  const options: { value: string; label: string }[] = [
    { value: "all", label: "All" },
    { value: "unchecked", label: "Needs Check" },
    { value: "checked", label: "Checked" },
    { value: "done", label: "Activity Done" },
    { value: "no-activity", label: "No Activity" },
  ];
  return (
    <div className="flex gap-1.5">
      {options.map((o) => {
        const params = new URLSearchParams({
          tab,
          ...(o.value !== "all" ? { status: o.value } : {}),
          ...(team ? { team } : {}),
          ...(category ? { category } : {}),
          ...(q ? { q } : {}),
        });
        return (
          <a
            key={o.value}
            href={`/leads/last-activity-check?${params.toString()}`}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              current === o.value
                ? "bg-[#072929] text-white"
                : "bg-white border border-[#E0E0E0] text-[#072929] hover:bg-[#F7F9F5]"
            }`}
          >
            {o.label}
          </a>
        );
      })}
    </div>
  );
}
