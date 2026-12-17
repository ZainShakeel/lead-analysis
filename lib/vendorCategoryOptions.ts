import { prisma } from "@/lib/prisma";

// Distinct vendorCategory tag values across all leads, for populating the
// "Category" filter dropdown. vendorCategory can hold multiple tags joined
// with ";" (e.g. "HR;Payroll") — this splits and dedupes down to individual
// tags so each appears once in the dropdown regardless of how it was combined
// on any given lead.
export async function getVendorCategoryOptions(): Promise<string[]> {
  const rows = await prisma.lead.findMany({
    where: { vendorCategory: { not: null } },
    select: { vendorCategory: true },
    distinct: ["vendorCategory"],
  });

  const tags = new Set<string>();
  for (const row of rows) {
    for (const tag of (row.vendorCategory ?? "").split(";")) {
      const trimmed = tag.trim();
      if (trimmed) tags.add(trimmed);
    }
  }

  return Array.from(tags).sort((a, b) => a.localeCompare(b));
}
