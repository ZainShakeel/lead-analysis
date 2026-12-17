import type { LeadCategory } from "@prisma/client";

// Maps raw "Lead Status" values seen in HubSpot exports to our LeadCategory
// enum. Add synonyms here as real export files reveal variant spellings.
const RAW_STATUS_TO_CATEGORY: Record<string, LeadCategory> = {
  "ni": "NI",
  "nql": "NQL",
  "unresponsive": "Unresponsive",
  "sent to qa": "SentToQA",
  "sent-to-qa": "SentToQA",
  "qa on hold": "QAOnHold",
  "qa-on-hold": "QAOnHold",
  "unapproved": "Unapproved",
};

export function mapRawStatusToCategory(raw: string | undefined | null): LeadCategory | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  return RAW_STATUS_TO_CATEGORY[key] ?? null;
}

export const CATEGORY_LABELS: Record<LeadCategory, string> = {
  NI: "NI",
  NQL: "NQL",
  Unresponsive: "Unresponsive",
  SentToQA: "Sent to QA",
  QAOnHold: "QA On Hold",
  Unapproved: "Unapproved",
};

export const CATEGORY_SLUGS: Record<LeadCategory, string> = {
  NI: "ni",
  NQL: "nql",
  Unresponsive: "unresponsive",
  SentToQA: "sent-to-qa",
  QAOnHold: "qa-on-hold",
  Unapproved: "unapproved",
};

export const SLUG_TO_CATEGORY: Record<string, LeadCategory> = Object.fromEntries(
  (Object.entries(CATEGORY_SLUGS) as [LeadCategory, string][]).map(([category, slug]) => [slug, category])
);

export function hubspotUrlFor(recordId: string): string {
  return `https://app.hubspot.com/contacts/6107502/record/0-1/${recordId}`;
}
