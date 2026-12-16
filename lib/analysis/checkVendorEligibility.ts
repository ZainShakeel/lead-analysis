import type { Lead } from "@prisma/client";

export interface VendorEligibilityResult {
  eligible: boolean;
  suggestedVendor?: string;
  reason: string;
}

/**
 * STUB — not wired to a real data source yet.
 *
 * Future implementation: for Unapproved / Sent to QA / QA On Hold leads
 * (only after the Day+2 wait has elapsed since statusChangeDate), parse
 * the "All in One Vendor Checklist" workbook at:
 *   C:\Users\Zain ul Abideen\Downloads\All in One Vendor checklist (1).xlsx
 * (15 sheets, one per vendor category such as HR/Medical/Legal — each with
 * vendor name, employee-count range, and industry-fit rows) and compare
 * the lead's employee count / industry / pain points against it to see if
 * a vendor OTHER than the one originally pitched could take the lead.
 * "eligible: true" results populate the Re-Engagement Opportunities tab.
 *
 * TODO: no HubSpot writes happen here — this only produces a
 * recommendation, it does not update HubSpot.
 */
export async function checkVendorEligibility(
  lead: Lead
): Promise<VendorEligibilityResult> {
  return {
    eligible: false,
    reason: "Not evaluated — checkVendorEligibility() is a placeholder.",
  };
}
