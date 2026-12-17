"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { SOURCE_OPTIONS } from "@/lib/sourceLabels";

const fieldClass =
  "rounded-lg border border-[#E0E0E0] bg-white text-sm px-3 py-1.5 text-[#072929] focus:outline-none focus:ring-2 focus:ring-[#B1FA63] focus:border-transparent";

export function LeadFilters({ categoryOptions = [] }: { categoryOptions?: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`${pathname}?${params.toString()}`);
  }

  const activeSource = searchParams.get("source") ?? "";
  const activeCategory = searchParams.get("vendorCategory") ?? "";

  return (
    <div className="flex flex-wrap items-center gap-3 mb-4">
      <select
        className={fieldClass}
        value={activeSource}
        onChange={(e) => setParam("source", e.target.value)}
      >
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
          onChange={(e) => setParam("vendorCategory", e.target.value)}
        >
          <option value="">All Categories</option>
          {categoryOptions.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      )}

      <input
        type="text"
        placeholder="Filter by owner"
        className={fieldClass}
        defaultValue={searchParams.get("owner") ?? ""}
        onBlur={(e) => setParam("owner", e.target.value)}
      />

      <input
        type="date"
        className={fieldClass}
        defaultValue={searchParams.get("from") ?? ""}
        onChange={(e) => setParam("from", e.target.value)}
      />
      <input
        type="date"
        className={fieldClass}
        defaultValue={searchParams.get("to") ?? ""}
        onChange={(e) => setParam("to", e.target.value)}
      />
    </div>
  );
}
