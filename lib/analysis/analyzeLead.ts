import type { Lead } from "@prisma/client";

export interface AnalyzeLeadResult {
  verdict: "Valid" | "Invalid";
  evidence: string;
  remark: string;
}

/**
 * STUB — not wired to a real data source yet.
 *
 * Future implementation: for an NI/NQL lead, fetch all HubSpot call
 * transcripts via the HubSpot API, pick the longest transcript (most
 * conversation happened), and judge whether the SDR's NI/NQL marking is
 * actually supported by what was said — an evidence-based, per-lead
 * judgment call (e.g. via an LLM call with the transcript + SDR note as
 * context), not a keyword match. "Invalid" verdicts are what populate the
 * Target Leads tab.
 *
 * TODO: no HubSpot writes happen here or anywhere downstream of this
 * function — this is read/analysis only until write-back is a separate,
 * explicitly-approved phase.
 */
export async function analyzeLead(lead: Lead): Promise<AnalyzeLeadResult> {
  return {
    verdict: "Valid",
    evidence: `Stub: no transcript analysis performed yet for lead ${lead.hubspotRecordId}.`,
    remark: "Not analyzed — analyzeLead() is a placeholder.",
  };
}
