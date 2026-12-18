import Link from "next/link";

// Server-rendered All/NI/NQL filter tabs for Target Leads, sitting next to
// the Pushed-status filter — same pure-Link query-string technique as
// PushedFilter.tsx (no client state, always resets to page 1).
export function LeadCategoryFilter({
  current,
  searchParams,
}: {
  current?: string;
  searchParams: Record<string, string | undefined>;
}) {
  function hrefFor(leadCategory: "" | "NI" | "NQL") {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (value && key !== "page" && key !== "leadCategory") params.set(key, value);
    }
    if (leadCategory) params.set("leadCategory", leadCategory);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }

  const options: { value: "" | "NI" | "NQL"; label: string }[] = [
    { value: "", label: "All" },
    { value: "NI", label: "NI" },
    { value: "NQL", label: "NQL" },
  ];

  return (
    <div className="inline-flex gap-1 rounded-lg border border-[#E0E0E0] bg-white p-1 mb-4 shadow-sm">
      {options.map((opt) => (
        <Link
          key={opt.value || "all"}
          href={hrefFor(opt.value)}
          className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
            (current ?? "") === opt.value
              ? "bg-[#072929] text-white"
              : "text-[#072929]/70 hover:bg-[#F7F9F5]"
          }`}
        >
          {opt.label}
        </Link>
      ))}
    </div>
  );
}
