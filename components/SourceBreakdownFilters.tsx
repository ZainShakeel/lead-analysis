"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { CATEGORY_LABELS } from "@/lib/categoryMap";
import type { LeadCategory } from "@prisma/client";

const CATEGORY_OPTIONS: { value: LeadCategory | "all"; label: string }[] = [
  { value: "all", label: "All" },
  ...(Object.entries(CATEGORY_LABELS) as [LeadCategory, string][]).map(([value, label]) => ({
    value,
    label,
  })),
];

const fieldClass =
  "rounded-lg border border-[#E0E0E0] bg-white text-sm px-3 py-1.5 text-[#072929] focus:outline-none focus:ring-2 focus:ring-[#B1FA63] focus:border-transparent";

export function SourceBreakdownFilters({
  currentCategory,
  currentFrom,
  currentTo,
}: {
  currentCategory: string;
  currentFrom: string;
  currentTo: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "all") params.set(key, value);
    else params.delete(key);
    router.push(`${pathname}?${params.toString()}#recent-lead-source`);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="inline-flex flex-wrap gap-1 rounded-lg border border-[#E0E0E0] bg-white p-1 shadow-sm">
        {CATEGORY_OPTIONS.map((opt) => {
          const isActive = currentCategory === opt.value || (currentCategory === "" && opt.value === "all");
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setParam("category", opt.value)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive ? "bg-[#072929] text-white" : "text-[#072929]/70 hover:bg-[#F7F9F5]"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <input
        type="date"
        className={fieldClass}
        defaultValue={currentFrom}
        onChange={(e) => setParam("from", e.target.value)}
        aria-label="From date"
      />
      <input
        type="date"
        className={fieldClass}
        defaultValue={currentTo}
        onChange={(e) => setParam("to", e.target.value)}
        aria-label="To date"
      />
    </div>
  );
}
