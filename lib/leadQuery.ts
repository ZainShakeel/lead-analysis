import type { Prisma } from "@prisma/client";

export interface LeadSearchParams {
  source?: string;
  owner?: string;
  from?: string;
  to?: string;
  page?: string;
}

export function buildLeadWhere(params: LeadSearchParams): Prisma.LeadWhereInput {
  const where: Prisma.LeadWhereInput = {};

  if (params.source) where.recentLeadSource = params.source;
  if (params.owner) where.contactOwner = { contains: params.owner, mode: "insensitive" };
  if (params.from || params.to) {
    where.leadDate = {};
    if (params.from) where.leadDate.gte = new Date(params.from);
    if (params.to) where.leadDate.lte = new Date(params.to);
  }

  return where;
}
