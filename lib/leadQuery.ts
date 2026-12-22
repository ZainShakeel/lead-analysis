import type { Prisma } from "@prisma/client";
import { SOURCE_LABEL_TO_DB_VALUE, type SourceOption } from "@/lib/sourceLabels";

export interface LeadSearchParams {
  source?: string;
  owner?: string;
  from?: string;
  to?: string;
  page?: string;
  vendorCategory?: string;
  q?: string;
}

// Shared by every tab's search box — matches the lead's name, email, or
// phone against the typed text. Exported so pages that build their own
// `where` on a different model (AnalysisResult, AlternateNumber, etc.)
// can nest it under their `lead: { ... }` relation filter instead.
export function buildLeadSearchWhere(q: string | undefined): Prisma.LeadWhereInput {
  if (!q || !q.trim()) return {};
  const term = q.trim();
  return {
    OR: [
      { firstName: { contains: term, mode: "insensitive" } },
      { lastName: { contains: term, mode: "insensitive" } },
      { email: { contains: term, mode: "insensitive" } },
      { phone: { contains: term, mode: "insensitive" } },
    ],
  };
}

export function buildLeadWhere(params: LeadSearchParams): Prisma.LeadWhereInput {
  const where: Prisma.LeadWhereInput = { ...buildLeadSearchWhere(params.q) };

  // `source` arrives as the UI's short label (e.g. "CP") — map it to the
  // actual DB value ("Channel Partner") before querying, since the two
  // differ for Channel Partner. Falls back to the raw value if it's not
  // one of the known options, so no filter silently disappears.
  if (params.source) {
    where.recentLeadSource = SOURCE_LABEL_TO_DB_VALUE[params.source as SourceOption] ?? params.source;
  }
  if (params.owner) where.contactOwner = { contains: params.owner, mode: "insensitive" };
  if (params.from || params.to) {
    where.leadDate = {};
    if (params.from) where.leadDate.gte = new Date(params.from);
    if (params.to) where.leadDate.lte = new Date(params.to);
  }
  // vendorCategory can hold multiple ";"-joined tags per lead (e.g.
  // "HR;Payroll") — `contains` matches any lead whose tag list includes
  // the selected one, without needing to split/compare arrays in SQL.
  if (params.vendorCategory) {
    where.vendorCategory = { contains: params.vendorCategory, mode: "insensitive" };
  }

  return where;
}
