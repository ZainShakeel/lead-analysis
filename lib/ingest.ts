import * as XLSX from "xlsx";
import { prisma } from "./prisma";
import { mapRawStatusToCategory, hubspotUrlFor } from "./categoryMap";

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
  return isNaN(d.getTime()) ? null : d;
}

export interface IngestResult {
  rawRowCount: number;
  newLeadCount: number;
  skippedExisting: number;
  skippedUnmappedStatus: number;
}

/**
 * Parses an uploaded CSV/XLSX buffer, diffs it against all previously-seen
 * HubSpot Record IDs, and inserts ONLY genuinely new leads. Leads already
 * ingested on a prior day are left untouched — their existing stage and
 * any analysis is preserved, never overwritten or re-analyzed.
 */
export async function ingestUpload(buffer: Buffer, fileName: string): Promise<IngestResult> {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];
  const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

  const rawRowCount = rows.length;
  let newLeadCount = 0;
  let skippedExisting = 0;
  let skippedUnmappedStatus = 0;

  const snapshot = await prisma.uploadSnapshot.create({
    data: { rawRowCount, newLeadCount: 0, fileName },
  });

  for (const row of rows) {
    const recordId = pick(row, "Record ID", "record id", "hubspot record id");
    if (!recordId) continue;

    const existing = await prisma.lead.findUnique({ where: { hubspotRecordId: recordId } });
    if (existing) {
      skippedExisting++;
      continue;
    }

    const rawStatus = pick(row, "Lead Status", "Category", "Status");
    const category = mapRawStatusToCategory(rawStatus);
    if (!category) {
      skippedUnmappedStatus++;
      continue;
    }

    await prisma.lead.create({
      data: {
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
        statusChangeDate: parseDate(pick(row, "Status Change Date")) ?? new Date(),
        uploadSnapshotId: snapshot.id,
      },
    });
    newLeadCount++;
  }

  await prisma.uploadSnapshot.update({
    where: { id: snapshot.id },
    data: { newLeadCount },
  });

  return { rawRowCount, newLeadCount, skippedExisting, skippedUnmappedStatus };
}
