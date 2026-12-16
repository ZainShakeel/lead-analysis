import Link from "next/link";

const PAGE_SIZE = 20;

export { PAGE_SIZE };

// Simple Prev/Next + page-number pagination. Builds hrefs by copying the
// current query params and swapping "page" — keeps filters intact across
// page changes without needing client-side state.
export function Pagination({
  currentPage,
  totalCount,
  searchParams,
}: {
  currentPage: number;
  totalCount: number;
  searchParams: Record<string, string | undefined>;
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  if (totalPages <= 1) return null;

  function hrefFor(page: number) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      if (value && key !== "page") params.set(key, value);
    }
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }

  // Keep the UI simple: show at most 7 page numbers centered on the current
  // page rather than rendering a link for every page when there are many.
  const windowSize = 7;
  let start = Math.max(1, currentPage - Math.floor(windowSize / 2));
  const end = Math.min(totalPages, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);
  const pageNumbers = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <div className="flex items-center justify-between mt-4 text-sm">
      <p className="text-gray-500">
        Page {currentPage} of {totalPages}
      </p>
      <div className="flex items-center gap-1">
        <Link
          href={hrefFor(Math.max(1, currentPage - 1))}
          aria-disabled={currentPage === 1}
          className={`rounded-md px-3 py-1.5 border border-[#E0E0E0] ${
            currentPage === 1
              ? "pointer-events-none text-gray-300"
              : "text-[#072929] hover:bg-[#F7F9F5]"
          }`}
        >
          Prev
        </Link>
        {pageNumbers.map((p) => (
          <Link
            key={p}
            href={hrefFor(p)}
            className={`rounded-md px-3 py-1.5 border ${
              p === currentPage
                ? "border-[#072929] bg-[#072929] text-white font-medium"
                : "border-[#E0E0E0] text-[#072929] hover:bg-[#F7F9F5]"
            }`}
          >
            {p}
          </Link>
        ))}
        <Link
          href={hrefFor(Math.min(totalPages, currentPage + 1))}
          aria-disabled={currentPage === totalPages}
          className={`rounded-md px-3 py-1.5 border border-[#E0E0E0] ${
            currentPage === totalPages
              ? "pointer-events-none text-gray-300"
              : "text-[#072929] hover:bg-[#F7F9F5]"
          }`}
        >
          Next
        </Link>
      </div>
    </div>
  );
}
