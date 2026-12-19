"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";

const fieldClass =
  "rounded-lg border border-[#E0E0E0] bg-white text-sm px-3 py-1.5 text-[#072929] focus:outline-none focus:ring-2 focus:ring-[#B1FA63] focus:border-transparent";

// Vendor + converted-date-range filter for the Conversions tab, same
// query-param-driven client pattern as LeadFilters.tsx.
export function ConversionsFilter({ vendorOptions }: { vendorOptions: string[] }) {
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

  const activeVendor = searchParams.get("vendor") ?? "";

  return (
    <div className="flex flex-wrap items-center gap-3 mb-4">
      <select className={fieldClass} value={activeVendor} onChange={(e) => setParam("vendor", e.target.value)}>
        <option value="">All Vendors</option>
        {vendorOptions.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>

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
