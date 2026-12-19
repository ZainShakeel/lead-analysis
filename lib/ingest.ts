import * as XLSX from "xlsx";
import { prisma } from "./prisma";
import { mapRawStatusToCategory, hubspotUrlFor } from "./categoryMap";
import { findAlternateNumber } from "./analysis/findAlternateNumber";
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
  rawRowCount: number;
  newLeadCount: number;
  skippedExisting: number;
  skippedUnmappedStatus: number;
  autoResearched: number;
}

function remarkFor(contactOwner: string | null | undefined, number: string, sourceLabel: string): string {
  return `@${contactOwner ?? "Contact Owner"} Number Updated: ${number}\nAlternative Contact Found: ${sourceLabel}\n@Umer Faraz @Khawaja Muhammad Yussaf`;
}

/**
 * For a newly-ingested Unresponsive lead with no usable phone on file,
 * tries Apollo then GetLeads for an alternate number and creates an
 * AlternateNumber row (stage moved to AlternativeNumbers). Silently does
 * nothing if neither API key is configured yet (findAlternateNumber
 * returns null in that case) — this never blocks the upload itself.
 */
async function autoResearchIfEligible(lead: Lead): Promise<boolean> {
  if (lead.category !== "Unresponsive") return false;
  if (lead.phone && lead.phone.trim() !== "") return false;

  const result = await findAlternateNumber(lead).catch(() => null);
  if (!result) return false;

  const sourceLabel =
    result.source === "Apollo" ? "Apollo waterfall phone enrichment" : "GetLeads contact lookup";
  const verificationStatus = result.doNotCall
    ? "DO NOT CALL — found via " + result.source
    : `Found via ${result.source} (unverified by human)`;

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
      if (await autoResearchIfEligible(lead)) {
        autoResearched++;
      }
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

  return { rawRowCount, newLeadCount, skippedExisting, skippedUnmappedStatus, autoResearched };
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
