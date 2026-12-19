import Link from "next/link";
import { CATEGORY_LABELS } from "@/lib/categoryMap";
import type { LeadCategory } from "@prisma/client";

// Server-rendered All/Unapproved/Sent to QA/QA On Hold filter tabs for the
// D+2 Checker — same pure-Link query-string technique as PushedFilter.tsx
// and LeadCategoryFilter.tsx (no client state, always resets to page 1).
export function D2CategoryFilter({
  current,
  searchParams,
  categories,
}: {
  current?: string;
  searchParams: Record<string, string | undefined>;
  categories: LeadCategory[];
}) {
  function hrefFor(leadCategory: string) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (value && key !== "page" && key !== "leadCategory") params.set(key, value);
    }
    if (leadCategory) params.set("leadCategory", leadCategory);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }

  return (
    <div className="inline-flex gap-1 rounded-lg border border-[#E0E0E0] bg-white p-1 mb-4 shadow-sm">
      <Link
        href={hrefFor("")}
        className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
          !current ? "bg-[#072929] text-white" : "text-[#072929]/70 hover:bg-[#F7F9F5]"
        }`}
      >
        All
      </Link>
      {categories.map((c) => (
        <Link
          key={c}
          href={hrefFor(c)}
          className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
            current === c ? "bg-[#072929] text-white" : "text-[#072929]/70 hover:bg-[#F7F9F5]"
          }`}
        >
          {CATEGORY_LABELS[c]}
        </Link>
      ))}
    </div>
  );
}
