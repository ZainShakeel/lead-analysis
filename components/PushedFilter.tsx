import Link from "next/link";

// Server-rendered Yes/No/All filter tabs for the "Note Pushed" status on the
// 3 derived tabs. Pure <Link> query-string navigation (no client state), same
// technique as Pagination.tsx's hrefFor — switching the filter always resets
// to page 1 so pagination and filter never disagree about what's showing.
export function PushedFilter({
  current,
  searchParams,
}: {
  current: "all" | "yes" | "no";
  searchParams: Record<string, string | undefined>;
}) {
  function hrefFor(pushed: "all" | "yes" | "no") {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (value && key !== "page" && key !== "pushed") params.set(key, value);
    }
    if (pushed !== "all") params.set("pushed", pushed);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }

  const options: { value: "all" | "yes" | "no"; label: string }[] = [
    { value: "all", label: "All" },
    { value: "no", label: "Not Pushed" },
    { value: "yes", label: "Pushed" },
  ];

  return (
    <div className="inline-flex gap-1 rounded-lg border border-[#E0E0E0] bg-white p-1 mb-4 shadow-sm">
      {options.map((opt) => (
        <Link
          key={opt.value}
          href={hrefFor(opt.value)}
          className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
            current === opt.value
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
