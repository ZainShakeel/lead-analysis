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
  return isNaN(d.getTime()) ? null : d;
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
  let autoResearched = 0;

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

    const created = await prisma.lead.create({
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

    if (await autoResearchIfEligible(created)) {
      autoResearched++;
    }
  }

  await prisma.uploadSnapshot.update({
    where: { id: snapshot.id },
    data: { newLeadCount },
  });

  return { rawRowCount, newLeadCount, skippedExisting, skippedUnmappedStatus, autoResearched };
}
