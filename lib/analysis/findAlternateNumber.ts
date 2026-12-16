import type { Lead } from "@prisma/client";

export interface AlternateNumberResult {
  number: string;
  source: "Apollo" | "GetLeads";
  verified: boolean;
}

/**
 * STUB — not wired to a real data source yet.
 *
 * Future implementation: for Unresponsive leads, and NI leads with a
 * number/contact-issue call outcome (Hang Up, Unreachable, Wrong Number,
 * Missing Information), look up an alternate phone number via the
 * Apollo.io or GetLeads.io APIs using the lead's name + company. Returns
 * null when no reliable alternate number is found — such leads must NOT
 * get an AlternateNumber row, they just stay in their base tab.
 *
 * TODO: no HubSpot writes happen here — this only researches a number,
 * it does not write it back into HubSpot.
 */
export async function findAlternateNumber(
  lead: Lead
): Promise<AlternateNumberResult | null> {
  return null;
}
