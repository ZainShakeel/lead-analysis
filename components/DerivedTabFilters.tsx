"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { SOURCE_OPTIONS } from "@/lib/sourceLabels";

const fieldClass =
  "rounded-lg border border-[#E0E0E0] bg-white text-sm px-3 py-1.5 text-[#072929] focus:outline-none focus:ring-2 focus:ring-[#B1FA63] focus:border-transparent";

// Team + Vendor Category filter dropdowns for the 3 derived tabs (Target
// Leads, Alternative Numbers, Re-Engagement) — same URL param names
// ("team", "category") and dropdown style as the base-tab filters, but a
// separate component since these tabs query via a `lead: { ... }` nested
// relation filter rather than a flat Lead where clause.
export function DerivedTabFilters({
  categoryOptions = [],
  reasonOptions,
}: {
  categoryOptions?: string[];
  /** e.g. [["nfa", "NFA"], ["dnc", "DNC"]] — only rendered when provided (Lead Nurturing). */
  reasonOptions?: [value: string, label: string][];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  }

  const activeTeam = searchParams.get("team") ?? "";
  const activeCategory = searchParams.get("category") ?? "";
  const activeReason = searchParams.get("reason") ?? "";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select className={fieldClass} value={activeTeam} onChange={(e) => setParam("team", e.target.value)}>
        <option value="">All Teams</option>
        {SOURCE_OPTIONS.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>

      {categoryOptions.length > 0 && (
        <select
          className={fieldClass}
          value={activeCategory}
          onChange={(e) => setParam("category", e.target.value)}
        >
          <option value="">All Categories</option>
          {categoryOptions.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      )}

      {reasonOptions && (
        <select className={fieldClass} value={activeReason} onChange={(e) => setParam("reason", e.target.value)}>
          <option value="">All Reasons</option>
          {reasonOptions.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
