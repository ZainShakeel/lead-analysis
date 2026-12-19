// Thin wrapper around HubSpot's CRM API for live read access from the
// deployed app. Requires HUBSPOT_PRIVATE_APP_TOKEN (a Private App token
// with read-only scopes: crm.objects.contacts.read,
// crm.schemas.contacts.read, crm.objects.notes.read, crm.objects.calls.read)
// — throws HubSpotNotConfiguredError if missing, rather than silently
// skipping. This client is READ-ONLY by design: it has no write/update
// methods, matching the standing rule that HubSpot writes only ever
// happen manually via the Chrome extension.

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
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`HubSpot API error ${res.status} on ${path}: ${body.slice(0, 300)}`);
  }
  return res.json();
}

export interface HubSpotContactStatus {
  lifecycleStage: string | null;
  leadStatus: string | null;
}

/** Live lifecycle/lead-status read for one contact, by HubSpot record ID. */
export async function getContactStatus(hubspotRecordId: string): Promise<HubSpotContactStatus> {
  const data = await hubspotFetch(
    `/crm/v3/objects/contacts/${hubspotRecordId}?properties=lifecyclestage,hs_lead_status`
  );
  return {
    lifecycleStage: data?.properties?.lifecyclestage ?? null,
    leadStatus: data?.properties?.hs_lead_status ?? null,
  };
}

/** True once HubSpot shows the contact has moved past "lead"/Unapproved into an actual opportunity. */
export function isConvertedStage(status: HubSpotContactStatus): boolean {
  const stage = (status.lifecycleStage ?? "").toLowerCase();
  return stage === "opportunity" || stage === "customer" || stage === "salesqualifiedlead";
}

export interface HubSpotNote {
  body: string;
  createdAt: string;
}

export interface HubSpotCall {
  title: string | null;
  summary: string | null;
  durationMs: number | null;
  createdAt: string;
}

export interface HubSpotContactActivity {
  notes: HubSpotNote[];
  calls: HubSpotCall[];
}

/**
 * Fetches a contact's notes and call engagements (with HubSpot's own
 * AI-generated call summary where available) for transcript/notes-based
 * analysis. Sorted newest first.
 */
export async function getContactActivity(hubspotRecordId: string): Promise<HubSpotContactActivity> {
  const [notesRes, callsRes] = await Promise.all([
    hubspotFetch(
      `/crm/v3/objects/contacts/${hubspotRecordId}/associations/notes?limit=50`
    ).catch(() => ({ results: [] })),
    hubspotFetch(
      `/crm/v3/objects/contacts/${hubspotRecordId}/associations/calls?limit=50`
    ).catch(() => ({ results: [] })),
  ]);

  const noteIds: string[] = (notesRes?.results ?? []).map((r: { id: string }) => r.id);
  const callIds: string[] = (callsRes?.results ?? []).map((r: { id: string }) => r.id);

  const notes: HubSpotNote[] = [];
  for (const id of noteIds.slice(0, 50)) {
    const note = await hubspotFetch(
      `/crm/v3/objects/notes/${id}?properties=hs_note_body,hs_createdate`
    ).catch(() => null);
    if (note?.properties?.hs_note_body) {
      notes.push({
        body: note.properties.hs_note_body,
        createdAt: note.properties.hs_createdate ?? note.createdAt,
      });
    }
  }

  const calls: HubSpotCall[] = [];
  for (const id of callIds.slice(0, 50)) {
    const call = await hubspotFetch(
      `/crm/v3/objects/calls/${id}?properties=hs_call_title,hs_call_body,hs_call_summary,hs_ai_call_summary,hs_call_duration,hs_timestamp`
    ).catch(() => null);
    if (call?.properties) {
      const summary =
        call.properties.hs_ai_call_summary ?? call.properties.hs_call_summary ?? call.properties.hs_call_body ?? null;
      calls.push({
        title: call.properties.hs_call_title ?? null,
        summary,
        durationMs: call.properties.hs_call_duration ? Number(call.properties.hs_call_duration) : null,
        createdAt: call.properties.hs_timestamp ?? call.createdAt,
      });
    }
  }

  notes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  calls.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return { notes, calls };
}
