import type { Lead } from "@prisma/client";
import { getContactActivity, HubSpotNotConfiguredError } from "@/lib/hubspotClient";
import { askClaude, extractJson, ClaudeNotConfiguredError } from "@/lib/claudeClient";
import { getVendorChecklistCsv, getAllVendorCategoryNames } from "@/lib/vendorChecklist";
import { AnalysisNotConfiguredError } from "@/lib/analysis/analyzeLead";

export interface VendorEligibilityResult {
  eligible: boolean;
  suggestedVendor?: string;
  reason: string;
}

/**
 * For Unapproved / Sent to QA / QA On Hold leads, fetches HubSpot notes +
 * call summaries, compares against the "All in One Vendor Checklist"
 * workbook (committed at data/vendor-checklist.xlsx, one sheet per vendor
 * category) via Claude, and judges whether the lead fits a DIFFERENT
 * vendor/category than the one originally pursued — a genuine cross-
 * vendor re-approach signal, not routine same-vendor warm nurture.
 * "eligible: true" results populate the Re-Engagement Opportunities tab.
 *
 * This is the Day-0 pre-analysis step: it runs as soon as the lead lands
 * in one of the three categories, independent of the Day+2 CF wait — the
 * wait only gates WHEN the D+2 Checker's "Check Status" acts on this
 * result, not when the analysis itself happens.
 *
 * Throws AnalysisNotConfiguredError if HUBSPOT_PRIVATE_APP_TOKEN or
 * ANTHROPIC_API_KEY is unset. Never writes to HubSpot.
 */
export async function checkVendorEligibility(lead: Lead): Promise<VendorEligibilityResult> {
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
      .map((c) => `[Call ${c.createdAt}] ${c.title ?? ""}\n${c.summary ?? "(no summary)"}`)
      .join("\n\n") || "(no calls on file)";

  const originalChecklist = getVendorChecklistCsv(lead.vendorCategory);
  const allCategories = getAllVendorCategoryNames();

  const prompt = `You are deciding whether a sales lead currently marked "${lead.category}" in HubSpot (originally pursued for the "${lead.vendorCategory ?? "unknown"}" vendor category) should be re-approached for a DIFFERENT vendor/category — a genuine cross-vendor fit, not routine same-vendor warm nurture.

Lead: ${lead.firstName ?? ""} ${lead.lastName ?? ""}
Originally pursued category: ${lead.vendorCategory ?? "(unknown)"}
Notes for lead health: ${lead.notesForLeadHealth ?? "(none)"}

HubSpot notes:
${notesText}

HubSpot calls:
${callsText}

${originalChecklist ? `Original category's vendor checklist (for reference — vendor names as columns, employee-count/fit criteria as values):\n${originalChecklist.slice(0, 3000)}` : ""}

Available vendor categories: ${allCategories.join(", ")}

Judge STRICTLY: only mark eligible=true if the lead's own words/situation (company size, industry, explicitly stated need) point to a vendor/category OTHER than "${lead.vendorCategory ?? "the original one"}" that it wasn't being pursued for. Ordinary interest in the SAME category/vendor it was already being pitched is NOT eligible — that's normal nurture, not a re-approach signal. An empty note, a generic disqualification, or no concrete need mentioned is NOT eligible. Do not invent a fit that isn't supported by the evidence above.

Respond with ONLY a JSON object, no other text:
{"eligible": true or false, "suggestedVendor": "vendor/category name if eligible, else empty string", "reason": "one or two sentences citing the specific evidence"}`;

  let raw: string;
  try {
    raw = await askClaude(prompt);
  } catch (err) {
    if (err instanceof ClaudeNotConfiguredError) throw new AnalysisNotConfiguredError(err);
    throw err;
  }

  const parsed = extractJson<{ eligible: boolean; suggestedVendor?: string; reason: string }>(raw);

  return {
    eligible: Boolean(parsed.eligible),
    suggestedVendor: parsed.suggestedVendor || undefined,
    reason: parsed.reason ?? "",
  };
}
