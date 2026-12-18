import type { Lead } from "@prisma/client";
import { findPhoneViaApollo, ApolloNotConfiguredError } from "@/lib/apolloClient";
import { findPhoneViaGetLeads, GetLeadsNotConfiguredError } from "@/lib/getleadsClient";

export interface AlternateNumberResult {
  number: string;
  source: "Apollo" | "GetLeads";
  verified: boolean;
  doNotCall: boolean;
}

/**
 * For leads with missing/invalid contact info, looks up an alternate phone
 * number by name + email via Apollo first, falling back to GetLeads (by
 * email) when Apollo has no match. Returns null when neither source finds
 * a number, or when neither is configured (APOLLO_API_KEY /
 * GETLEADS_API_KEY unset) — callers should treat null as "needs manual
 * research", not "no alternate number exists".
 *
 * Does not write anything to HubSpot — this only researches a number.
 * Whatever creates the AlternateNumber row from this result must set
 * `researchRemark` to:
 *   `@${lead.contactOwner} Number Updated: ${result.number}\nAlternative Contact Found: Apollo waterfall phone enrichment\n@Umer Faraz @Khawaja Muhammad Yussaf`
 * (or "GetLeads contact lookup" for the GetLeads source) — exact spellings
 * "Umer Faraz" / "Khawaja Muhammad Yussaf" are confirmed, do not alter.
 */
export async function findAlternateNumber(lead: Lead): Promise<AlternateNumberResult | null> {
  try {
    const apolloResult = await findPhoneViaApollo({
      firstName: lead.firstName,
      lastName: lead.lastName,
      email: lead.email,
    });
    if (apolloResult) {
      return {
        number: apolloResult.phone,
        source: "Apollo",
        verified: false,
        doNotCall: apolloResult.doNotCall,
      };
    }
  } catch (err) {
    if (!(err instanceof ApolloNotConfiguredError)) throw err;
  }

  if (lead.email) {
    try {
      const getLeadsResult = await findPhoneViaGetLeads(lead.email);
      if (getLeadsResult) {
        return {
          number: getLeadsResult.phone,
          source: "GetLeads",
          verified: false,
          doNotCall: false,
        };
      }
    } catch (err) {
      if (!(err instanceof GetLeadsNotConfiguredError)) throw err;
    }
  }

  return null;
}
