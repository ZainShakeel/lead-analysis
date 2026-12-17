// One-off historical data migration: Google Sheet ("DG | Lead Analysis - Dec")
// -> Postgres (Lead / AnalysisResult / AlternateNumber / VendorReengagement).
//
// Run order matters: base category tabs first (creates Lead rows with
// stage=Base), then derived tabs (move stage + attach the derived record).
// This way a lead that appears in both a base tab and a derived tab ends up
// with the derived stage only — never duplicated across tabs.
//
// Usage: node scripts/migrate-sheet-data.js

const { PrismaClient } = require("@prisma/client");
const fs = require("fs");
const path = require("path");

const prisma = new PrismaClient();
const DATA_DIR = path.join(__dirname, "migration-data");

function loadTab(fileName) {
  const raw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, fileName), "utf-8"));
  const [header, ...rows] = raw.values;
  return { header, rows };
}

// Pull the trailing numeric HubSpot object id out of a HubSpot record URL,
// e.g. https://app.hubspot.com/contacts/6107502/record/0-1/266969121568 -> "266969121568"
function recordIdFromUrl(url) {
  if (!url || typeof url !== "string") return null;
  const m = url.match(/(\d{6,})\s*$/);
  return m ? m[1] : null;
}

function cleanEmail(v) {
  if (!v || typeof v !== "string") return null;
  const t = v.trim();
  if (!t || t === "#ERROR!") return null;
  return t;
}

function cleanPhone(v) {
  if (!v || typeof v !== "string") return null;
  const t = v.trim();
  if (!t || t === "#ERROR!" || t === "-") return null;
  return t;
}

function cleanStr(v) {
  if (v === undefined || v === null) return null;
  const t = String(v).trim();
  if (!t || t === "-" || t === "#ERROR!") return null;
  return t;
}

function parseDate(v) {
  const s = cleanStr(v);
  if (!s) return null;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function ynToBool(v) {
  const s = cleanStr(v);
  if (!s) return false;
  return /^y(es)?$/i.test(s);
}

function splitName(full) {
  if (!full) return { firstName: null, lastName: null };
  const parts = full.trim().split(/\s+/);
  if (parts.length === 1) return { firstName: parts[0], lastName: null };
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
}

const stats = {
  base: {},
  targetLeads: { created: 0, skipped: 0, notePushedTrue: 0 },
  dayTwoChunk: { created: 0, skipped: 0, notePushedTrue: 0 },
  altNumbers: { created: 0, skipped: 0, notePushedTrue: 0 },
};

// ---------------------------------------------------------------------
// Base category tabs: NI, NQL, Unresponsive, Unapproved, SentToQA, QAOnHold
// Columns (NI/NQL/Unresponsive): Report Date, First Name, Last Name,
//   HubSpot Link, Phone Number, Email, Lead Status, Verdict, Analysis,
//   Recent Lead Source, Category
// Columns (Unapproved): Report Date, First Name, Last Name, HubSpot Link,
//   Re-approach Status, DG Note (HubSpot), Phone Number, Email,
//   Recent Lead Source, Category
// Columns (SentToQA/QAOnHold): Report Date, First Name, Last Name,
//   HubSpot Link, Phone Number, Email, Lead Status, Verdict,
//   Vendor Checklist Check, Recent Lead Source, Category
// ---------------------------------------------------------------------
const BASE_TABS = [
  { file: "NI.json", category: "NI", kind: "niNqlStyle" },
  { file: "NQL.json", category: "NQL", kind: "niNqlStyle" },
  { file: "Unresponsive.json", category: "Unresponsive", kind: "niNqlStyle" },
  { file: "Unapproved.json", category: "Unapproved", kind: "unapprovedStyle" },
  { file: "SentToQA.json", category: "SentToQA", kind: "qaStyle" },
  { file: "QAOnHold.json", category: "QAOnHold", kind: "qaStyle" },
];

async function migrateBaseTab({ file, category, kind }) {
  const { rows } = loadTab(file);
  let created = 0,
    updated = 0,
    skipped = 0;

  for (const row of rows) {
    if (!row || row.length === 0) {
      skipped++;
      continue;
    }

    let reportDate, firstName, lastName, hubspotUrl, phone, email, notesForLeadHealth, sdrQaNotes, recentLeadSource;

    if (kind === "niNqlStyle") {
      [reportDate, firstName, lastName, hubspotUrl, phone, email, , , , recentLeadSource] = row;
      // Verdict + Analysis -> sdrQaNotes (combined, since niNqlStyle has no separate note column we keep)
      const verdict = cleanStr(row[7]);
      const analysis = cleanStr(row[8]);
      sdrQaNotes = [verdict, analysis].filter(Boolean).join(" | ") || null;
    } else if (kind === "unapprovedStyle") {
      [reportDate, firstName, lastName, hubspotUrl, , sdrQaNotes, phone, email, recentLeadSource] = row;
    } else if (kind === "qaStyle") {
      [reportDate, firstName, lastName, hubspotUrl, phone, email, , , , recentLeadSource] = row;
      const verdict = cleanStr(row[7]);
      const vendorCheck = cleanStr(row[8]);
      sdrQaNotes = [verdict, vendorCheck].filter(Boolean).join(" | ") || null;
    }

    const recordId = recordIdFromUrl(hubspotUrl);
    if (!recordId) {
      skipped++;
      continue;
    }

    const existing = await prisma.lead.findUnique({ where: { hubspotRecordId: recordId } });

    const data = {
      hubspotRecordId: recordId,
      firstName: cleanStr(firstName),
      lastName: cleanStr(lastName),
      email: cleanEmail(email),
      phone: cleanPhone(phone),
      category,
      recentLeadSource: cleanStr(recentLeadSource),
      leadDate: parseDate(reportDate),
      hubspotUrl: cleanStr(hubspotUrl) || `https://app.hubspot.com/contacts/6107502/record/0-1/${recordId}`,
      sdrQaNotes: cleanStr(sdrQaNotes),
    };

    if (!existing) {
      await prisma.lead.create({ data: { ...data, stage: "Base" } });
      created++;
    } else {
      // Never overwrite existing non-null fields with null; only fill gaps.
      const patch = {};
      for (const [k, v] of Object.entries(data)) {
        if (v !== null && v !== undefined && (existing[k] === null || existing[k] === undefined)) {
          patch[k] = v;
        }
      }
      if (Object.keys(patch).length > 0) {
        await prisma.lead.update({ where: { id: existing.id }, data: patch });
      }
      updated++;
    }
  }

  stats.base[category] = { created, updated, skipped, total: rows.length };
  console.log(`[Base:${category}] created=${created} updated=${updated} skipped=${skipped} total=${rows.length}`);
}

// ---------------------------------------------------------------------
// Target Leads tab (NI/NQL re-approach candidates)
// Columns: Lead Date, First Name, Last Name, Company, HubSpot Link,
//   Re-Approach (HubSpot note), Notes posted in HubSpot (Y/N),
//   Phone Number, Email, Category, NQL Reason, Record ID
// ---------------------------------------------------------------------
async function migrateTargetLeads() {
  const { rows } = loadTab("TargetLeads.json");

  for (const row of rows) {
    if (!row || row.length === 0) {
      stats.targetLeads.skipped++;
      continue;
    }
    const [leadDate, firstName, lastName, , hubspotUrl, remark, notePushedYN, phone, email, category, nqlReason, explicitRecordId] = row;

    const recordId = cleanStr(explicitRecordId) || recordIdFromUrl(hubspotUrl);
    if (!recordId) {
      stats.targetLeads.skipped++;
      continue;
    }

    const remarkText = cleanStr(remark) || cleanStr(nqlReason) || "Re-approach candidate (migrated from sheet)";
    const notePushed = ynToBool(notePushedYN);

    let lead = await prisma.lead.findUnique({ where: { hubspotRecordId: recordId } });
    const baseData = {
      hubspotRecordId: recordId,
      firstName: cleanStr(firstName),
      lastName: cleanStr(lastName),
      email: cleanEmail(email),
      phone: cleanPhone(phone),
      category: /NQL/i.test(category || "") ? "NQL" : "NI",
      leadDate: parseDate(leadDate),
      hubspotUrl: cleanStr(hubspotUrl) || `https://app.hubspot.com/contacts/6107502/record/0-1/${recordId}`,
      stage: "TargetLeads",
    };

    if (!lead) {
      lead = await prisma.lead.create({ data: baseData });
    } else {
      await prisma.lead.update({ where: { id: lead.id }, data: { stage: "TargetLeads" } });
    }

    const existingResult = await prisma.analysisResult.findUnique({ where: { leadId: lead.id } });
    if (!existingResult) {
      await prisma.analysisResult.create({
        data: {
          leadId: lead.id,
          verdict: "Invalid",
          evidence: cleanStr(nqlReason) || "Migrated from historical sheet — original evidence not captured in source row.",
          remark: remarkText,
          notePushed,
          pushedAt: notePushed ? parseDate(leadDate) : null,
        },
      });
      stats.targetLeads.created++;
      if (notePushed) stats.targetLeads.notePushedTrue++;
    } else {
      stats.targetLeads.skipped++;
    }
  }

  console.log(
    `[TargetLeads] created=${stats.targetLeads.created} skipped=${stats.targetLeads.skipped} notePushed=true:${stats.targetLeads.notePushedTrue}`
  );
}

// ---------------------------------------------------------------------
// Day-2 Chunk tab -> ReEngagement stage + VendorReengagement model
// Columns: Check Date, Status Group, In Status Since, First Name, Last Name,
//   Company, HubSpot Link, Current Lead Status, Action, Vendor to Push,
//   Push Note, Phone Number, Email, Category, Recent Lead Source,
//   Notes posted in HubSpot (Y/N), Record ID
// Some rows are placeholder status-notes (dashes, no HubSpot link) — skip.
// Some rows are missing trailing Y/N + Record ID columns — handle raggedly.
// ---------------------------------------------------------------------
async function migrateDayTwoChunk() {
  const { rows } = loadTab("Day2Chunk.json");

  for (const row of rows) {
    if (!row || row.length === 0) {
      stats.dayTwoChunk.skipped++;
      continue;
    }
    const [checkDate, statusGroup, inStatusSince, firstName, lastName, , hubspotUrl, , action, vendorToPush, pushNote, phone, email, category, recentLeadSource, notePushedYN, explicitRecordId] = row;

    // Placeholder status-note rows have no real HubSpot link.
    if (!hubspotUrl || !String(hubspotUrl).startsWith("http")) {
      stats.dayTwoChunk.skipped++;
      continue;
    }

    const recordId = cleanStr(explicitRecordId) || recordIdFromUrl(hubspotUrl);
    if (!recordId) {
      stats.dayTwoChunk.skipped++;
      continue;
    }

    const remarkText = cleanStr(pushNote) || cleanStr(action) || "Re-engagement candidate (migrated from sheet)";
    const notePushed = ynToBool(notePushedYN);

    let categoryEnum = "Unapproved";
    if (/sent\s*to\s*qa/i.test(statusGroup || "")) categoryEnum = "SentToQA";
    else if (/qa\s*on\s*hold/i.test(statusGroup || "")) categoryEnum = "QAOnHold";
    else if (/unapproved/i.test(statusGroup || "")) categoryEnum = "Unapproved";
    else if (category) {
      const c = cleanStr(category);
      if (c && ["NI", "NQL", "Unresponsive", "SentToQA", "QAOnHold", "Unapproved"].includes(c)) categoryEnum = c;
    }

    let lead = await prisma.lead.findUnique({ where: { hubspotRecordId: recordId } });
    const baseData = {
      hubspotRecordId: recordId,
      firstName: cleanStr(firstName),
      lastName: cleanStr(lastName),
      email: cleanEmail(email),
      phone: cleanPhone(phone),
      category: categoryEnum,
      recentLeadSource: cleanStr(recentLeadSource),
      hubspotUrl: cleanStr(hubspotUrl),
      stage: "ReEngagement",
      statusChangeDate: parseDate(inStatusSince) || parseDate(checkDate),
    };

    if (!lead) {
      lead = await prisma.lead.create({ data: baseData });
    } else {
      await prisma.lead.update({ where: { id: lead.id }, data: { stage: "ReEngagement" } });
    }

    const existingVendor = await prisma.vendorReengagement.findUnique({ where: { leadId: lead.id } });
    if (!existingVendor) {
      await prisma.vendorReengagement.create({
        data: {
          leadId: lead.id,
          originalVendorReason: cleanStr(action) || "Not captured in source row",
          suggestedVendor: cleanStr(vendorToPush),
          remark: remarkText,
          statusChangeDate: parseDate(inStatusSince) || parseDate(checkDate) || new Date(),
          notePushed,
          pushedAt: notePushed ? parseDate(checkDate) : null,
        },
      });
      stats.dayTwoChunk.created++;
      if (notePushed) stats.dayTwoChunk.notePushedTrue++;
    } else {
      stats.dayTwoChunk.skipped++;
    }
  }

  console.log(
    `[DayTwoChunk/ReEngagement] created=${stats.dayTwoChunk.created} skipped=${stats.dayTwoChunk.skipped} notePushed=true:${stats.dayTwoChunk.notePushedTrue}`
  );
}

// ---------------------------------------------------------------------
// Alternative Number Opportunities -> AlternativeNumbers stage + AlternateNumber model
// Columns: Report Date, Prospect / Company Name, HubSpot Link,
//   Primary Phone Number, Alternate Number, Notes posted in HubSpot (Y/N),
//   Issue Type, Email, Status
// No explicit Record ID column -> extract from HubSpot Link.
// "Prospect / Company Name" is "Name / Company" combined -> split on " / ".
// ---------------------------------------------------------------------
async function migrateAlternativeNumbers() {
  const { rows } = loadTab("AlternativeNumbers.json");

  for (const row of rows) {
    if (!row || row.length === 0) {
      stats.altNumbers.skipped++;
      continue;
    }
    const [reportDate, nameCompany, hubspotUrl, primaryPhone, altPhone, notePushedYN, issueType, email, statusNote] = row;

    const recordId = recordIdFromUrl(hubspotUrl);
    if (!recordId) {
      stats.altNumbers.skipped++;
      continue;
    }
    if (!altPhone || !cleanStr(altPhone)) {
      // No alternate number actually found — per schema comment, these
      // should not get an AlternateNumber row at all.
      stats.altNumbers.skipped++;
      continue;
    }

    const namePart = (nameCompany || "").split(" / ")[0];
    const { firstName, lastName } = splitName(cleanStr(namePart));
    const notePushed = ynToBool(notePushedYN);

    // Determine source (Apollo vs GetLeads) from the free-text Status column.
    let source = "GetLeads";
    if (/apollo/i.test(statusNote || "")) source = "Apollo";
    else if (/getleads/i.test(statusNote || "")) source = "GetLeads";

    let lead = await prisma.lead.findUnique({ where: { hubspotRecordId: recordId } });
    const baseData = {
      hubspotRecordId: recordId,
      firstName,
      lastName,
      email: cleanEmail(email),
      phone: cleanPhone(primaryPhone),
      category: "Unresponsive",
      leadDate: parseDate(reportDate),
      hubspotUrl: cleanStr(hubspotUrl),
      stage: "AlternativeNumbers",
    };

    if (!lead) {
      lead = await prisma.lead.create({ data: baseData });
    } else {
      await prisma.lead.update({ where: { id: lead.id }, data: { stage: "AlternativeNumbers" } });
    }

    const existingAlt = await prisma.alternateNumber.findUnique({ where: { leadId: lead.id } });
    if (!existingAlt) {
      await prisma.alternateNumber.create({
        data: {
          leadId: lead.id,
          originalNumber: cleanPhone(primaryPhone),
          alternateNumber: cleanStr(altPhone),
          source,
          verificationStatus: cleanStr(issueType) || "Unverified",
          researchRemark: cleanStr(statusNote) || "Migrated from historical sheet",
          notePushed,
          pushedAt: notePushed ? parseDate(reportDate) : null,
        },
      });
      stats.altNumbers.created++;
      if (notePushed) stats.altNumbers.notePushedTrue++;
    } else {
      stats.altNumbers.skipped++;
    }
  }

  console.log(
    `[AlternativeNumbers] created=${stats.altNumbers.created} skipped=${stats.altNumbers.skipped} notePushed=true:${stats.altNumbers.notePushedTrue}`
  );
}

async function main() {
  console.log("=== Phase 1: Base category tabs ===");
  for (const tab of BASE_TABS) {
    await migrateBaseTab(tab);
  }

  console.log("\n=== Phase 2: Target Leads (NI/NQL re-approach) ===");
  await migrateTargetLeads();

  console.log("\n=== Phase 3: Day-2 Chunk -> Re-Engagement ===");
  await migrateDayTwoChunk();

  console.log("\n=== Phase 4: Alternative Numbers ===");
  await migrateAlternativeNumbers();

  console.log("\n=== Done ===");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
