"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";

const SOURCES = ["SMS", "Email", "PPC", "CP"];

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

  return (
    <div className="flex flex-wrap gap-3 mb-4">
      <select
        className="rounded-md border border-gray-300 text-sm px-2 py-1"
        defaultValue={searchParams.get("source") ?? ""}
        onChange={(e) => setParam("source", e.target.value)}
      >
        <option value="">All sources</option>
        {SOURCES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>

      <input
        type="text"
        placeholder="Filter by owner"
        className="rounded-md border border-gray-300 text-sm px-2 py-1"
        defaultValue={searchParams.get("owner") ?? ""}
        onBlur={(e) => setParam("owner", e.target.value)}
      />

      <input
        type="date"
        className="rounded-md border border-gray-300 text-sm px-2 py-1"
        defaultValue={searchParams.get("from") ?? ""}
        onChange={(e) => setParam("from", e.target.value)}
      />
      <input
        type="date"
        className="rounded-md border border-gray-300 text-sm px-2 py-1"
        defaultValue={searchParams.get("to") ?? ""}
        onChange={(e) => setParam("to", e.target.value)}
      />
    </div>
  );
}
