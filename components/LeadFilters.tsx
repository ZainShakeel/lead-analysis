"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { SOURCE_OPTIONS } from "@/lib/sourceLabels";

const fieldClass =
  "rounded-lg border border-[#E0E0E0] bg-white text-sm px-3 py-1.5 text-[#072929] focus:outline-none focus:ring-2 focus:ring-[#B1FA63] focus:border-transparent";

export function LeadFilters() {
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

  return (
    <div className="flex flex-wrap items-center gap-3 mb-4">
      <div className="inline-flex gap-1 rounded-lg border border-[#E0E0E0] bg-white p-1 shadow-sm">
        {SOURCE_OPTIONS.map((s) => {
          const isActive = activeSource === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setParam("source", isActive ? "" : s)}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
                isActive ? "bg-[#072929] text-white" : "text-[#072929]/70 hover:bg-[#F7F9F5]"
              }`}
            >
              {s}
            </button>
          );
        })}
      </div>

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
