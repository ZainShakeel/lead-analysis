import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/PageHeader";
import { D2CheckerTable, type D2CheckerRow } from "@/components/D2CheckerTable";
import { Pagination, PAGE_SIZE } from "@/components/Pagination";
import { D2CategoryFilter } from "@/components/D2CategoryFilter";
import type { Prisma, LeadCategory } from "@prisma/client";

export const dynamic = "force-dynamic";

const D2_CATEGORIES: LeadCategory[] = ["Unapproved", "SentToQA", "QAOnHold"];

const DAY2_MS = 2 * 24 * 60 * 60 * 1000;

type D2StatusFilter =
  | "all"
  | "waiting"
  | "ready"
  | "checking"
  | "done"
  | "analyzing"
  | "analyzed";

const STATUS_VALUES: D2StatusFilter[] = ["waiting", "ready", "checking", "done", "analyzing", "analyzed"];

export default async function D2CheckerPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; leadCategory?: string; status?: string }>;
}) {
  const { page, leadCategory, status } = await searchParams;
  const currentPage = Math.max(1, parseInt(page ?? "1", 10) || 1);
  const statusFilter: D2StatusFilter = STATUS_VALUES.includes(status as D2StatusFilter)
    ? (status as D2StatusFilter)
    : "all";

  const where: Prisma.LeadWhereInput = {
    stage: "Base",
    category:
      leadCategory && D2_CATEGORIES.includes(leadCategory as LeadCategory)
        ? (leadCategory as LeadCategory)
        : { in: D2_CATEGORIES },
  };

  if (statusFilter === "checking") {
    where.d2CheckRequestedAt = { not: null };
  } else if (statusFilter === "analyzing") {
    where.reengagementAnalysisRequestedAt = { not: null };
  } else if (statusFilter === "analyzed") {
    where.reengagementAnalysisResult = { not: null };
  } else if (statusFilter === "done") {
    where.d2CheckResult = { not: null };
    where.reengagementAnalysisResult = null;
  } else if (statusFilter === "waiting" || statusFilter === "ready") {
    where.d2CheckRequestedAt = null;
    where.d2CheckResult = null;
  }

  // "waiting" vs "ready" both depend on statusChangeDate vs now, which
  // Prisma can't filter on directly (it's a runtime comparison, not a
  // stored boolean) — fetch the candidate set and filter in memory, same
  // null-date-is-ready rule as the table/API already use.
  const needsInMemorySplit = statusFilter === "waiting" || statusFilter === "ready";

  const [totalCountRaw, leadsRaw] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      orderBy: { statusChangeDate: "asc" },
      ...(needsInMemorySplit ? {} : { skip: (currentPage - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    }),
  ]);

  const now = Date.now();
  const isReady = (statusChangeDate: Date | null) =>
    !statusChangeDate || now - statusChangeDate.getTime() >= DAY2_MS;

  let leads = leadsRaw;
  let totalCount = totalCountRaw;
  if (needsInMemorySplit) {
    const filtered = leadsRaw.filter((l) =>
      statusFilter === "ready" ? isReady(l.statusChangeDate) : !isReady(l.statusChangeDate)
    );
    totalCount = filtered.length;
    leads = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  }

  const rows: D2CheckerRow[] = leads.map((l) => ({
    id: l.id,
    firstName: l.firstName,
    lastName: l.lastName,
    category: l.category,
    hubspotUrl: l.hubspotUrl,
    statusChangeDate: l.statusChangeDate ? l.statusChangeDate.toISOString() : null,
    d2CheckRequestedAt: l.d2CheckRequestedAt ? l.d2CheckRequestedAt.toISOString() : null,
    d2CheckResult: l.d2CheckResult,
    d2CheckCompletedAt: l.d2CheckCompletedAt ? l.d2CheckCompletedAt.toISOString() : null,
    reengagementAnalysisRequestedAt: l.reengagementAnalysisRequestedAt
      ? l.reengagementAnalysisRequestedAt.toISOString()
      : null,
    reengagementAnalysisResult: l.reengagementAnalysisResult,
    reengagementAnalysisCompletedAt: l.reengagementAnalysisCompletedAt
      ? l.reengagementAnalysisCompletedAt.toISOString()
      : null,
  }));

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 md:px-10">
      <PageHeader
        title="D+2 Checker"
        subtitle={`Unapproved / Sent to QA / QA On Hold leads wait here until 2 days after their status change date, so a human operator can verify in HubSpot that the CF team hasn't already converted them before vendor-reengagement analysis runs. ${totalCount} lead(s) matching.`}
      />
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <D2CategoryFilter current={leadCategory} searchParams={{ page, leadCategory, status }} categories={D2_CATEGORIES} />
        <D2StatusFilterControl current={statusFilter} searchParams={{ page, leadCategory, status }} />
      </div>
      <D2CheckerTable rows={rows} />
      <Pagination
        currentPage={currentPage}
        totalCount={totalCount}
        searchParams={{ page, leadCategory, status }}
      />
    </div>
  );
}

function D2StatusFilterControl({
  current,
  searchParams,
}: {
  current: D2StatusFilter;
  searchParams: Record<string, string | undefined>;
}) {
  const options: { value: D2StatusFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "waiting", label: "Waiting" },
    { value: "ready", label: "Ready" },
    { value: "checking", label: "Checking" },
    { value: "done", label: "Checked" },
    { value: "analyzing", label: "Analyzing" },
    { value: "analyzed", label: "Analyzed" },
  ];

  function hrefFor(value: D2StatusFilter) {
    const params = new URLSearchParams();
    for (const [key, v] of Object.entries(searchParams)) {
      if (v && key !== "page" && key !== "status") params.set(key, v);
    }
    if (value !== "all") params.set("status", value);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }

  return (
    <div className="inline-flex flex-wrap gap-1 rounded-lg border border-[#E0E0E0] bg-white p-1 shadow-sm">
      {options.map((opt) => (
        <a
          key={opt.value}
          href={hrefFor(opt.value)}
          className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
            current === opt.value ? "bg-[#072929] text-white" : "text-[#072929]/70 hover:bg-[#F7F9F5]"
          }`}
        >
          {opt.label}
        </a>
      ))}
    </div>
  );
}
