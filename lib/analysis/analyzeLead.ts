import type { Lead } from "@prisma/client";
import { getContactActivity, HubSpotNotConfiguredError } from "@/lib/hubspotClient";
import { askClaude, extractJson, ClaudeNotConfiguredError } from "@/lib/claudeClient";

export interface AnalyzeLeadResult {
  verdict: "Valid" | "Invalid";
  evidence: string;
  remark: string;
}

export class AnalysisNotConfiguredError extends Error {
  constructor(cause: Error) {
    super(`Lead analysis requires both HubSpot and Claude API access: ${cause.message}`);
    this.name = "AnalysisNotConfiguredError";
  }
}

/**
 * For an NI/NQL lead, fetches HubSpot notes + call summaries, picks the
 * most substantive conversation evidence, and asks Claude to judge
 * whether the SDR's NI/NQL marking is actually supported by what was
 * said — an evidence-based, per-lead judgment call, not a keyword match.
 * "Invalid" verdicts (the SDR's disqualification doesn't hold up) are
 * what populate the Target Leads tab.
 *
 * Throws AnalysisNotConfiguredError if HUBSPOT_PRIVATE_APP_TOKEN or
 * ANTHROPIC_API_KEY is unset — callers should treat that as "needs manual
 * analysis in a Claude Code session", not silently skip the lead.
 *
 * Never writes anything to HubSpot — read/analysis only. Whatever writes
 * the result (AnalysisResult row) is a separate step; the note Push to
 * HubSpot remains a manual Chrome-extension action per the standing rule.
 */
export async function analyzeLead(lead: Lead): Promise<AnalyzeLeadResult> {
  let activity;
  try {
    activity = await getContactActivity(lead.hubspotRecordId);
  } catch (err) {
    if (err instanceof HubSpotNotConfiguredError) throw new AnalysisNotConfiguredError(err);
    throw err;
  }

  const notesText = activity.notes.map((n) => `[Note ${n.createdAt}] ${n.body}`).join("\n\n") || "(no notes on file)";
  const callsText =
    activity.calls
      .map((c) => `[Call ${c.createdAt}, ${c.durationMs ? Math.round(c.durationMs / 1000) + "s" : "duration unknown"}] ${c.title ?? ""}\n${c.summary ?? "(no summary)"}`)
      .join("\n\n") || "(no calls on file)";

  const prompt = `You are auditing a sales lead that an SDR marked as "${lead.category}" (Not Interested / Not Qualified) in HubSpot. Your job is to decide whether that disqualification actually holds up against the evidence, or whether this lead should be reconsidered as a genuine target lead.

Lead: ${lead.firstName ?? ""} ${lead.lastName ?? ""}
SDR sub-status reason given: ${lead.sdrSubStatus ?? "(none recorded)"}
Notes for lead health: ${lead.notesForLeadHealth ?? "(none)"}

HubSpot notes:
${notesText}

HubSpot calls:
${callsText}

Judge strictly on evidence actually present above — do not invent interest that isn't there. A lead is only "Invalid" (meaning the SDR's disqualification does NOT hold up, and this should become a Target Lead) if there is a concrete, genuine signal: expressed interest in a product, a scheduled follow-up, a stated budget/timeline, or a clear mismatch between the disqualification reason and what was actually said (e.g. marked "not interested" but the transcript shows real engagement). A quiet voicemail, an empty note, a generic "no answer", or truly disinterested conversation is "Valid" (the SDR's call was correct) — do not manufacture a false positive.

Respond with ONLY a JSON object, no other text:
{"verdict": "Valid" or "Invalid", "evidence": "one or two sentences citing the specific note/call content that supports this", "remark": "if Invalid, a short to-the-point re-approach note citing the concrete reason; if Valid, an empty string"}`;

  let raw: string;
  try {
    raw = await askClaude(prompt);
  } catch (err) {
    if (err instanceof ClaudeNotConfiguredError) throw new AnalysisNotConfiguredError(err);
    throw err;
  }

  const parsed = extractJson<{ verdict: string; evidence: string; remark: string }>(raw);
  const verdict = parsed.verdict === "Invalid" ? "Invalid" : "Valid";

  return {
    verdict,
    evidence: parsed.evidence ?? "",
    remark: parsed.remark ?? "",
  };
}
