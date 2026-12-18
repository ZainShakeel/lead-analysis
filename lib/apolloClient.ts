// Thin wrapper around Apollo.io's REST API for live alternate-phone lookup
// from the deployed app. Requires APOLLO_API_KEY — throws
// ApolloNotConfiguredError if missing, rather than silently skipping.

export class ApolloNotConfiguredError extends Error {
  constructor() {
    super("Apollo is not connected yet — set APOLLO_API_KEY in Vercel's environment variables.");
    this.name = "ApolloNotConfiguredError";
  }
}

function getKey(): string {
  const key = process.env.APOLLO_API_KEY;
  if (!key) throw new ApolloNotConfiguredError();
  return key;
}

export interface ApolloPhoneResult {
  phone: string;
  doNotCall: boolean;
}

/**
 * Matches a person by name + email/company via Apollo's People Match
 * endpoint and returns their best available phone number, if any.
 * Returns null when Apollo has no confident match or no phone on file.
 */
export async function findPhoneViaApollo(input: {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  companyName?: string | null;
}): Promise<ApolloPhoneResult | null> {
  const apiKey = getKey();

  const res = await fetch("https://api.apollo.io/api/v1/people/match", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-cache",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      first_name: input.firstName ?? undefined,
      last_name: input.lastName ?? undefined,
      email: input.email ?? undefined,
      organization_name: input.companyName ?? undefined,
      reveal_phone_number: true,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Apollo API error ${res.status}: ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  const person = data?.person;
  if (!person) return null;

  const numbers: { raw_number?: string; sanitized_number?: string; dnc_status?: string | null }[] =
    person.phone_numbers ?? [];
  const best = numbers.find((n) => n.sanitized_number || n.raw_number);
  if (!best) return null;

  return {
    phone: best.sanitized_number ?? best.raw_number ?? "",
    doNotCall: Boolean(best.dnc_status),
  };
}
