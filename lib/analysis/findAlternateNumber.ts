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
 *
 * TODO: whatever code eventually creates the AlternateNumber row from this
 * result must set `researchRemark` to the exact note text that will be
 * posted to HubSpot when the push-queue is processed:
 *   `@${lead.contactOwner} Number updated! ${result.number} @Umer Faraz @Khawaja Muhammad Yussaf`
 * (exact spellings — "Umer Faraz", "Khawaja Muhammad Yussaf" — are confirmed,
 * do not alter). The user can still edit this via the EditableNote UI before
 * pushing; this is just the default.
 */
export async function findAlternateNumber(
  lead: Lead
): Promise<AlternateNumberResult | null> {
  return null;
}
