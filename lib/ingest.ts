import * as XLSX from "xlsx";
import { prisma } from "./prisma";
import { mapRawStatusToCategory, hubspotUrlFor } from "./categoryMap";
import { findAlternateNumber } from "./analysis/findAlternateNumber";
import { checkVendorEligibility } from "./analysis/checkVendorEligibility";
import { AnalysisNotConfiguredError } from "./analysis/analyzeLead";
import type { Lead } from "@prisma/client";

// Flexible column lookup — HubSpot export headers vary in spacing/casing.
function pick(row: Record<string, unknown>, ...names: string[]): string | undefined {
  const keys = Object.keys(row);
  for (const name of names) {
    const match = keys.find((k) => k.trim().toLowerCase() === name.toLowerCase());
    if (match && row[match] != null && String(row[match]).trim() !== "") {
      return String(row[match]).trim();
    }
  }
  return undefined;
}

function parseDate(value: string | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  // Guards against Excel serial-date numbers that slip through as raw
  // numbers (misread as milliseconds-since-epoch by `new Date()`) rather
  // than being converted to real dates — sanity-bound to a plausible range.
  if (d.getFullYear() < 1990 || d.getFullYear() > 2100) return null;
  return d;
}

export interface IngestResult {
  uploadSnapshotId: string;
  rawRowCount: number;
  newLeadCount: number;
  skippedExisting: number;
  skippedUnmappedStatus: number;
  autoResearched: number;
  sentToLeadNurturing: number;
  preAnalyzed: number;
  categoryBreakdown: Record<string, number>;
}

function remarkFor(contactOwner: string | null | undefined, number: string, sourceLabel: string): string {
  return `@${contactOwner ?? "Contact Owner"} Number Updated: ${number}\nAlternative Contact Found: ${sourceLabel}\n@Umer Faraz @Khawaja Muhammad Yussaf`;
}

// Sub-status values (from "SDR Sub Status - NQL" / "- Not Interested" /
// "- Follow Up") that indicate a contact-info problem rather than a
// genuine disqualification — these are the leads worth researching an
// alternate number for, per the user's explicit pipeline spec.
const NUMBER_ISSUE_PATTERN = /wrong number|unreachable|missing information|unresponsive|no answer|invalid number|disconnected/i;

function hasNumberIssue(lead: Pick<Lead, "category" | "sdrSubStatus">): boolean {
  if (lead.category === "Unresponsive") return true;
  if ((lead.category === "NI" || lead.category === "NQL") && lead.sdrSubStatus) {
    return NUMBER_ISSUE_PATTERN.test(lead.sdrSubStatus);
  }
  return false;
}

/**
 * For a newly-ingested lead whose category/sub-status indicates a
 * contact-info problem (Unresponsive, or NI/NQL with a Wrong
 * Number/Unreachable/Missing Information/etc. sub-status), tries Apollo
 * then GetLeads for an alternate number. Runs even when a phone IS on
 * file — these sub-statuses mean the on-file number itself failed (wrong,
 * disconnected, no answer), not that the field is empty, so the existing
 * number can't be used to decide eligibility. A found, callable number
 * moves the lead to Alternative Numbers; a DNC-flagged or not-found
 * result moves it to Lead Nurturing instead (per spec — not callable, so
 * it doesn't stay in active outreach). Silently does nothing if neither
 * API key is configured yet (findAlternateNumber returns null in that
 * case) — this never blocks the upload itself, and the lead is simply
 * left in its base category tab for a later manual research pass.
 */
async function autoResearchIfEligible(lead: Lead): Promise<"found" | "nurturing" | "skipped"> {
  if (!hasNumberIssue(lead)) return "skipped";

  const result = await findAlternateNumber(lead).catch(() => null);
  if (!result) return "skipped";

  if (result.doNotCall) {
    await prisma.lead.update({ where: { id: lead.id }, data: { stage: "LeadNurturing" } });
    return "nurturing";
  }

  const sourceLabel =
    result.source === "Apollo" ? "Apollo waterfall phone enrichment" : "GetLeads contact lookup";
  const verificationStatus = `Found via ${result.source} (unverified by human)`;

  await prisma.$transaction([
    prisma.alternateNumber.create({
      data: {
        leadId: lead.id,
        originalNumber: lead.phone,
        alternateNumber: result.number,
        source: result.source,
        verificationStatus,
        researchRemark: remarkFor(lead.contactOwner, result.number, sourceLabel),
      },
    }),
    prisma.lead.update({ where: { id: lead.id }, data: { stage: "AlternativeNumbers" } }),
  ]);

  return "found";
}

const DAY0_CATEGORIES: Lead["category"][] = ["Unapproved", "SentToQA", "QAOnHold"];

/**
 * For a newly-ingested lead in Unapproved/SentToQA/QAOnHold, runs the
 * Day-0 vendor-fit pre-analysis immediately (independent of the Day+2 CF
 * wait — that wait only gates when the D+2 Checker's "Check Status" acts
 * on this result, not when the analysis itself happens). Writes
 * preAnalysisVerdict/-Note/-SuggestedVendor/-CompletedAt so the D+2
 * Checker has a verdict ready the moment the lead's wait elapses.
 *
 * Silently does nothing if HubSpot or Claude API access isn't configured
 * yet (checkVendorEligibility throws AnalysisNotConfiguredError in that
 * case) — this never blocks the upload itself, and the lead is simply
 * left with preAnalysisVerdict: null for a later manual pre-analysis pass
 * in a Claude Code session, exactly as today.
 */
async function autoPreAnalyzeIfEligible(lead: Lead): Promise<boolean> {
  if (!DAY0_CATEGORIES.includes(lead.category)) return false;

  let result;
  try {
    result = await checkVendorEligibility(lead);
  } catch (err) {
    if (err instanceof AnalysisNotConfiguredError) return false;
    throw err;
  }

  await prisma.lead.update({
    where: { id: lead.id },
    data: {
      preAnalysisVerdict: result.eligible ? "ReApproach" : "NoSignal",
      preAnalysisNote: result.eligible ? result.reason : null,
      preAnalysisSuggestedVendor: result.eligible ? result.suggestedVendor ?? null : null,
      preAnalysisCompletedAt: new Date(),
    },
  });

  return true;
}

/**
 * Parses an uploaded CSV/XLSX buffer, diffs it against all previously-seen
 * HubSpot Record IDs, and inserts ONLY genuinely new leads. Leads already
 * ingested on a prior day are left untouched — their existing stage and
 * any analysis is preserved, never overwritten or re-analyzed.
 *
 * Batched rather than one row-at-a-time: a multi-thousand-row HubSpot
 * export doing a sequential findUnique+create per row blows past a
 * serverless function's execution timeout. Existing IDs are fetched once,
 * new rows are built in memory, and inserted via createMany.
 */
export async function ingestUpload(buffer: Buffer, fileName: string): Promise<IngestResult> {
  // cellDates: true — without it, some date-formatted cells come through as
  // raw Excel serial numbers (e.g. 46371.4) instead of Date objects, and
  // `new Date(46371.4)` misreads that as milliseconds-since-epoch (year 46371).
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];
  const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

  const rawRowCount = rows.length;
  let skippedExisting = 0;
  let skippedUnmappedStatus = 0;
  let autoResearched = 0;
  let sentToLeadNurturing = 0;
  let preAnalyzedCount = 0;

  const snapshot = await prisma.uploadSnapshot.create({
    data: { rawRowCount, newLeadCount: 0, fileName },
  });

  const existingIds = new Set(
    (await prisma.lead.findMany({ select: { hubspotRecordId: true } })).map((l) => l.hubspotRecordId)
  );

  const toInsert: Array<ReturnType<typeof buildLeadData>> = [];
  const seenInFile = new Set<string>();

  for (const row of rows) {
    const recordId = pick(row, "Record ID", "record id", "hubspot record id");
    if (!recordId) continue;

    if (existingIds.has(recordId) || seenInFile.has(recordId)) {
      skippedExisting++;
      continue;
    }

    const rawStatus = pick(row, "Lead Status", "Status");
    const category = mapRawStatusToCategory(rawStatus);
    if (!category) {
      skippedUnmappedStatus++;
      continue;
    }

    seenInFile.add(recordId);
    toInsert.push(buildLeadData(row, recordId, category, snapshot.id));
  }

  if (toInsert.length > 0) {
    await prisma.lead.createMany({ data: toInsert });
  }
  const newLeadCount = toInsert.length;

  // Auto-research only applies to a small subset (Unresponsive + no phone),
  // so re-fetch just those newly-created rows to run it.
  if (newLeadCount > 0) {
    const createdLeads = await prisma.lead.findMany({
      where: { hubspotRecordId: { in: toInsert.map((l) => l.hubspotRecordId) } },
    });
    for (const lead of createdLeads) {
      const outcome = await autoResearchIfEligible(lead);
      if (outcome === "found") autoResearched++;
      else if (outcome === "nurturing") sentToLeadNurturing++;

      const preAnalyzed = await autoPreAnalyzeIfEligible(lead);
      if (preAnalyzed) preAnalyzedCount++;
    }
  }

  const categoryBreakdown: Record<string, number> = {};
  for (const lead of toInsert) {
    categoryBreakdown[lead.category] = (categoryBreakdown[lead.category] ?? 0) + 1;
  }

  await prisma.uploadSnapshot.update({
    where: { id: snapshot.id },
    data: { newLeadCount, categoryBreakdown },
  });

  return {
    uploadSnapshotId: snapshot.id,
    rawRowCount,
    newLeadCount,
    skippedExisting,
    skippedUnmappedStatus,
    autoResearched,
    preAnalyzed: preAnalyzedCount,
    sentToLeadNurturing,
    categoryBreakdown,
  };
}

function buildLeadData(
  row: Record<string, unknown>,
  recordId: string,
  category: NonNullable<ReturnType<typeof mapRawStatusToCategory>>,
  uploadSnapshotId: string
) {
  return {
    hubspotRecordId: recordId,
    firstName: pick(row, "First Name"),
    lastName: pick(row, "Last Name"),
    email: pick(row, "Email"),
    phone: pick(row, "Phone Number", "Phone"),
    category,
    recentLeadSource: pick(row, "Recent Lead Source", "Lead Source"),
    vendorCategory: pick(row, "Category", "SDR Vendor Category", "Vendor Category"),
    leadDate: parseDate(pick(row, "Lead Date", "Create Date")),
    contactOwner: pick(row, "Contact Owner", "Owner"),
    notesForLeadHealth: pick(row, "Notes for Lead Health"),
    sdrQaNotes: pick(row, "Unapproved for SDR Notes", "SDR Notes", "QA Notes"),
    sdrSubStatus: pick(
      row,
      "SDR Sub Status - NQL",
      "SDR Sub Status - Not Interested",
      "SDR Sub Status - Follow Up"
    ),
    hubspotUrl: hubspotUrlFor(recordId),
    // HubSpot exports never actually have a "Status Change Date" column —
    // "Last Activity Date" is the real proxy for when this lead's status
    // last moved. Falling back to "today" here silently broke the Day+2
    // wait rule for every Unapproved/QAOnHold lead (they'd never look old
    // enough), so prefer real dates from the export over the upload date.
    statusChangeDate:
      parseDate(pick(row, "Status Change Date")) ??
      parseDate(pick(row, "Last Activity Date")) ??
      parseDate(pick(row, "Lead Date", "Create Date")) ??
      new Date(),
    uploadSnapshotId,
  };
}
