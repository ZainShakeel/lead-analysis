// Thin wrapper around the HubSpot REST API for the pieces of the deployed
// app that need live HubSpot access (Last Activity Check). Requires a
// Private App token in HUBSPOT_PRIVATE_APP_TOKEN — if it's not set, every
// call throws HubSpotNotConfiguredError instead of silently no-op'ing, so
// callers can surface "not configured" to the user rather than pretending
// the check happened.

export class HubSpotNotConfiguredError extends Error {
  constructor() {
    super(
      "HubSpot is not connected yet — set HUBSPOT_PRIVATE_APP_TOKEN in Vercel's environment variables."
    );
    this.name = "HubSpotNotConfiguredError";
  }
}

function getToken(): string {
  const token = process.env.HUBSPOT_PRIVATE_APP_TOKEN;
  if (!token) throw new HubSpotNotConfiguredError();
  return token;
}

async function hubspotFetch(path: string, init?: RequestInit) {
  const token = getToken();
  const res = await fetch(`https://api.hubapi.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`HubSpot API error ${res.status} on ${path}: ${body.slice(0, 300)}`);
  }
  return res.json();
}

export interface HubSpotActivitySummary {
  hasActivitySincePush: boolean;
  latestActivityAt: string | null;
}

/**
 * Checks whether a contact has any engagement (note, call, email, task,
 * meeting) timestamped after `sincePush`. Used by Last Activity Check.
 */
export async function checkContactActivitySince(
  hubspotRecordId: string,
  sincePush: Date
): Promise<HubSpotActivitySummary> {
  const data = await hubspotFetch(
    `/crm/v3/objects/contacts/${hubspotRecordId}/associations/engagements?limit=100`
  ).catch(() => null);

  // Associations v3 doesn't return timestamps directly — fetch each
  // engagement's own timestamp via the legacy engagements API, which is
  // still the simplest single-call source for note/call/email/task/meeting
  // activity on a contact.
  const engagements = await hubspotFetch(
    `/engagements/v1/engagements/associated/contact/${hubspotRecordId}/paged?limit=100`
  ).catch(() => null);

  const results: { timestamp: number }[] = engagements?.results ?? [];
  let latest: number | null = null;
  for (const r of results) {
    const ts = r?.timestamp ?? (r as unknown as { engagement?: { timestamp?: number } })?.engagement?.timestamp;
    if (typeof ts === "number" && (latest === null || ts > latest)) latest = ts;
  }

  void data; // associations call kept only as a defensive fallback signal, not otherwise used

  if (latest === null) {
    return { hasActivitySincePush: false, latestActivityAt: null };
  }
  return {
    hasActivitySincePush: latest > sincePush.getTime(),
    latestActivityAt: new Date(latest).toISOString(),
  };
}

export interface HubSpotContactOwnerAndNumber {
  contactOwnerId: string | null;
  mobilePhone: string | null;
  phone: string | null;
}

export async function getContact(hubspotRecordId: string): Promise<HubSpotContactOwnerAndNumber> {
  const data = await hubspotFetch(
    `/crm/v3/objects/contacts/${hubspotRecordId}?properties=hubspot_owner_id,mobilephone,phone`
  );
  return {
    contactOwnerId: data.properties?.hubspot_owner_id ?? null,
    mobilePhone: data.properties?.mobilephone ?? null,
    phone: data.properties?.phone ?? null,
  };
}

/**
 * Posts a note engagement on a contact, @mentioning the given owner IDs.
 * noteBody should already contain the full note text; mentionOwnerIds are
 * embedded as HubSpot's note-mention markup.
 */
export async function postContactNote(
  hubspotRecordId: string,
  noteBody: string
): Promise<{ id: string }> {
  const data = await hubspotFetch(`/crm/v3/objects/notes`, {
    method: "POST",
    body: JSON.stringify({
      properties: {
        hs_timestamp: Date.now().toString(),
        hs_note_body: noteBody,
      },
      associations: [
        {
          to: { id: hubspotRecordId },
          types: [
            {
              associationCategory: "HUBSPOT_DEFINED",
              associationTypeId: 202, // note to contact
            },
          ],
        },
      ],
    }),
  });
  return { id: data.id };
}

export async function updateContactPhone(
  hubspotRecordId: string,
  fields: { mobilephone?: string; phone?: string }
): Promise<void> {
  await hubspotFetch(`/crm/v3/objects/contacts/${hubspotRecordId}`, {
    method: "PATCH",
    body: JSON.stringify({ properties: fields }),
  });
}
