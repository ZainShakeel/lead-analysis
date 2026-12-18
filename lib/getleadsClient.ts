// Thin wrapper around GetLeads.io's REST API, used as the Apollo fallback
// for alternate-number lookup. Requires GETLEADS_API_KEY — throws
// GetLeadsNotConfiguredError if missing.

export class GetLeadsNotConfiguredError extends Error {
  constructor() {
    super("GetLeads is not connected yet — set GETLEADS_API_KEY in Vercel's environment variables.");
    this.name = "GetLeadsNotConfiguredError";
  }
}

function getKey(): string {
  const key = process.env.GETLEADS_API_KEY;
  if (!key) throw new GetLeadsNotConfiguredError();
  return key;
}

export interface GetLeadsPhoneResult {
  phone: string;
}

/**
 * Looks up a contact's phone number by personal email via GetLeads.
 * Returns null when no profile/phone is found for that email.
 */
export async function findPhoneViaGetLeads(email: string): Promise<GetLeadsPhoneResult | null> {
  const apiKey = getKey();

  const res = await fetch("https://app.getleads.io/api/v1/contacts/lookup-by-email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`GetLeads API error ${res.status}: ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  const phone = data?.phone ?? data?.contact?.phone ?? null;
  if (!phone) return null;

  return { phone };
}
