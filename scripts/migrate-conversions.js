// One-off historical data migration: Google Sheet ("DG | Lead Analysis - Dec",
// "Conversion" tab) -> Postgres Conversion model.
//
// Of the 20 rows in the sheet, only 1 (Chris Varma) was actually flagged by
// this system's analysis (Target Leads). The other 19 converted directly
// (e.g. inbound Channel Partner leads going straight to Opportunity/Recon)
// without ever passing through Target Leads / Alternative Numbers /
// Re-Engagement. Per the user's explicit choice, all 20 are migrated: the 1
// flagged one as sourceType="TargetLead", the other 19 as sourceType="Direct".
//
// For the 15 of 20 that have no existing Lead row (never touched by the main
// Dec migration), a new Lead row is created here with stage="Resolved" and a
// best-effort LeadCategory guess from the sheet's narrative text (the
// sheet's own "Category" column is a vendor/industry category like "HR" or
// "Medical" - NOT the LeadCategory enum - so it's stored nowhere on Lead;
// only used here to help guess the historical status).
//
// Usage: node scripts/migrate-conversions.js

const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

function recordIdFromUrl(url) {
  if (!url || typeof url !== "string") return null;
  const m = url.match(/(\d{6,})\s*$/);
  return m ? m[1] : null;
}

function cleanStr(v) {
  if (v === undefined || v === null) return null;
  const t = String(v).trim();
  if (!t || t === "-" || t === "#ERROR!") return null;
  return t;
}

const SOURCE_MAP = {
  "PPC": "PPC",
  "SMS": "SMS",
  "Email": "Email",
  "Channel Partner": "Channel Partner",
};

// Best-effort LeadCategory guess from narrative text in the Opportunity-date
// and DG-notes columns. Checked in a fixed priority order since several rows
// mention more than one prior status (e.g. "was Unapproved ... then NQL").
// Precision isn't the point here - these Lead rows exist only so the
// Conversion FK is valid; "Unapproved" is the correct fallback since it's the
// most common prior state across this batch.
function guessCategory(narrativeText) {
  const t = (narrativeText || "").toLowerCase();
  if (t.includes("unapproved")) return "Unapproved";
  if (t.includes("sent to qa")) return "SentToQA";
  if (t.includes("qa on hold")) return "QAOnHold";
  if (t.includes("nql")) return "NQL";
  if (t.includes(" ni ") || t.includes("not interested")) return "NI";
  if (t.includes("unresponsive")) return "Unresponsive";
  return "Unapproved";
}

// Extract the clearest single date from the free-text date columns.
// Prefers a leading YYYY-MM-DD at the very start of the "Opportunity Date"
// column (many rows are "2026-12-04" or "2026-12-04; was Unapproved ..."),
// then falls back to the "Recent conversion YYYY-MM-DD" date embedded in the
// "Create / Conversion Date" column, then any YYYY-MM-DD found in either.
function extractConvertedAt(opportunityDateCol, createConversionCol) {
  const leading = cleanStr(opportunityDateCol)?.match(/^(\d{4}-\d{2}-\d{2})/);
  if (leading) return new Date(leading[1]);

  const recent = cleanStr(createConversionCol)?.match(/Recent conversion\s+(\d{4}-\d{2}-\d{2})/i);
  if (recent) return new Date(recent[1]);

  const anyInOpp = cleanStr(opportunityDateCol)?.match(/(\d{4}-\d{2}-\d{2})/);
  if (anyInOpp) return new Date(anyInOpp[1]);

  const anyInCreate = cleanStr(createConversionCol)?.match(/(\d{4}-\d{2}-\d{2})/);
  if (anyInCreate) return new Date(anyInCreate[1]);

  return null;
}

function extractLeadDate(createConversionCol) {
  const created = cleanStr(createConversionCol)?.match(/Created\s+(\d{4}-\d{2}-\d{2})/i);
  return created ? new Date(created[1]) : null;
}

// [HubSpot Link, First Name, Last Name, Source, Category, HubSpot Lead Status,
//  Contact Owner, Create/Conversion Date, Opportunity Date, QA Feedback, DG Notes, Vendor]
const ROWS = [
  ["https://app.hubspot.com/contacts/6107502/record/0-1/259340322705", "Patrick", "", "PPC", "Legal Practice Management", "Recon", "Craig Rodgers", "Created 2026-11-19 / Recent conversion 2026-12-02", "Opportunity 2026-11-23; marked NQL the same day; re-opened 2 Dec; Sent To QA and Recon on 2026-12-04", "Shares options with the firm's main decision maker...", "DG note posted 30 Nov by Zain: Re-approach... Lead was NQL when flagged; moved to Recon on 4 Dec.", "PracticePanther; MyCase"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/247687786841", "FREDERICK", "JOHNSON", "Channel Partner", "HR", "Opportunity", "Henry Ross", "Created 2026-09-10 / Recent conversion 2026-11-19", "2026-12-04", "Approved for Paychex: COMMUNION wants HR and payroll for 8 employees...", "Lead nuturing - Umer", "Paychex"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/265075319319", "Wazir Ali Muhammad Al-Haqq", "", "PPC", "Legal Practice Management", "Opportunity", "Simon Keller", "Created 2026-11-23 / Recent conversion 2026-11-28", "2026-11-30", "Approved for PracticePanther... Lead was NQL on 23 Nov.", "DG note posted 30 Nov by Zain... Lead was NQL on 23 Nov.", "PracticePanther"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/258758125077", "Marissa", "Willner", "Channel Partner", "HR", "Opportunity", "Kane Fletcher", "Created 2026-10-28 / Recent conversion 2026-11-12", "2 Nov 2026", "Approved for BambooHR, Paylocity and Paycom...", "Using Rippling; seeking affordable HR/payroll alternatives and an LMS...", "BambooHR; Paylocity; Paycom; Absorb"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/266590442141", "Chris", "Varma", "Channel Partner", "HR", "Opportunity", "Kane Fletcher", "Created 2026-12-01 / Recent conversion 2026-12-01", "7 Dec 2026", "No unapproved note on the record. QA vendor list: Paycom, Paychex, Absorb...", "DG note posted 3 Dec by Zain: Re-approach... Lead was NQL / Bogus Lead when flagged on 1 Dec; moved to Opportunity on 7 Dec.", "Absorb; Paycom; Paychex"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/266008952892", "Adeola", "", "PPC", "Medical", "Opportunity", "Emily Taylor", "Created 2026-11-28 / Recent conversion 2026-11-28", "30 Nov 2026", "First marked Unapproved on 28 Nov: Crownwealth Healthcare Services...", "Flagged by DG on 28 Nov... Unapproved for Tebra/Elation because the agency is home care...", "Tebra; Elation"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/262949587367", "Arnold Fosah", "", "SMS", "Medical", "Opportunity", "Kevin Fulton", "Created 2026-11-15 / Recent conversion 2026-11-15", "18 Nov 2026", "Approved for RXNT: linked to a psychiatric practice...", "Pushed for VALANT", "RXNT"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/245095137597", "Brandon", "Romo", "Channel Partner", "HR", "Opportunity", "Mason Smith", "Created 2026-08-28 / Recent conversion 2026-11-25", "8 Dec 2026", "Approved for ADP, Paychex and BambooHR... Earlier QA note (Sept) had him Unapproved for a long timeline.", "No DG note on the record. Lead was Unapproved in Sept, re-opened on 24 Nov...", "ADP; Paychex; BambooHR"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/250420030746", "Yatin", "", "SMS", "Medical", "Opportunity", "Emily Taylor", "Created 2026-09-23 / Recent conversion 2026-09-23", "2026-11-24; Sent To QA 2026-11-20, Unapproved 2026-11-21 (was also Unapproved 2026-09-23)", "QA manager note: current system in place...", "Re-Approch Unapproved chunk - Aug to Nov Pushed", "Novadontics"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/241794645280", "Richa", "Dua", "Channel Partner", "HR", "Recon", "Stephen Rodgers", "Created 2026-08-13 / Recent conversion 2026-12-04", "Opportunity 2026-08-13; Recon 2026-08-14; second Recon 2026-10-21; re-opened 2026-12-04, Sent To QA and Recon on 2026-12-04", "Global Talent Acquisition Manager...", "Re-Approch Unapproved chunk - Aug to Nov Pushed", "BambooHR; Asure; Isolved; Deel; Absorb"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/256914687827", "Anish", "Patel", "Channel Partner", "HR", "Opportunity", "Vanessa Sterling", "Created 2026-10-21 / Recent conversion 2026-12-01", "2026-12-03; was Unapproved 2026-10-22, re-opened 2026-12-01, Sent To QA 2026-12-03", "Earlier QA manager note (22 Oct): no buying intent...", "Re-Approch Unapproved chunk - Aug to Nov Pushed", "Asure; Paycor; Isolved"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/256540537638", "Cody", "Parks", "Channel Partner", "LMS", "Opportunity", "James Taylor", "Created 2026-10-20 / Recent conversion 2026-12-09", "2026-12-10; was Unapproved 2026-10-20, re-opened 2026-12-09, Sent To QA 2026-12-10", "Earlier QA manager note (20 Oct): not the decision maker...", "Re-Approch Unapproved chunk - Aug to Nov Pushed", "Absorb; Paycom; Paycor"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/255104176209", "Ayesha", "Davenport", "Channel Partner", "HR", "Opportunity", "Hannah Cole", "Created 2026-10-14 / Recent conversion 2026-11-23", "2026-11-24; was Unapproved 2026-10-15, re-opened 2026-11-23, Sent To QA 2026-11-24", "Earlier QA manager note (15 Oct): no active buying intent...", "Re-Approch Unapproved chunk - Aug to Nov Pushed", "Paycom; Paycor; Paylocity"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/254550083498", "Brittany", "Wetklow", "PPC", "Medical", "Opportunity", "Chris Thompson", "Created 2026-10-12 / Recent conversion 2026-10-12", "2026-12-03; was NQL 2026-10-16, Unapproved 2026-10-29, re-sent to QA 2026-12-03", "Earlier QA manager note (29 Oct): 12 month implementation timeline...", "Re-Approch Unapproved chunk - Aug to Nov Pushed", "Nextgen; ModMed"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/253695428377", "Sutton", "Kanta", "Channel Partner", "HR", "Opportunity", "Brian Foster", "Created 2026-10-07 / Recent conversion 2026-12-02", "2026-12-15; Sent To QA 2026-12-14, was Unapproved 2026-10-08, re-opened 2026-12-02", "Earlier QA manager note (8 Oct): insufficient buying intent...", "Re-Approch Unapproved chunk - Aug to Nov Pushed", "Rippling"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/243976449828", "Abby", "Brown", "Channel Partner", "LMS", "Opportunity", "Alex Kross", "Created 2026-08-24 / Recent conversion 2026-12-07", "2026-12-07; was Unapproved 2026-08-24, re-opened 2026-12-07, Sent To QA 2026-12-07", "No QA manager note on the record...", "Re-Approch Unapproved chunk - Aug to Nov Pushed", "Absorb; Paycom; Paycor"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/267193445133", "Lydia", "Kwon", "Channel Partner", "HR", "Opportunity", "Thomas Miller", "Created 2026-12-03 / Recent conversion 2026-12-03", "2026-12-04 (Sent To QA 2026-12-03, Unapproved 2026-12-03, then Opportunity 2026-12-04)", "No QA manager note on the record. Brief Hub notes...", "", "Asure; BambooHR; Paylocity; Paycom"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/267856151125", "Michael", "", "PPC", "HR", "Opportunity", "Grace Walker", "Created 2026-12-06 / Recent conversion 2026-12-06", "2026-12-07 (Sent To QA 2026-12-06, QA Manager Review, Unapproved 2026-12-06, then Opportunity 2026-12-07)", "No QA manager note on the record. SDR call note...", "", "ADP"],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/267576791092", "Lovae", "Castillo", "Channel Partner", "HR", "Opportunity", "adrian ross", "Created 2026-12-04 / Recent conversion 2026-12-04", "2026-12-07 (NQL 2026-12-01, re-opened to Open 2026-12-03, Sent To QA 2026-12-06, then Opportunity 2026-12-07)", "DG X LA pushed by Yussaf", "No DG re-approach note on this record.", ""],
  ["https://app.hubspot.com/contacts/6107502/record/0-1/268962174485", "Donald", "Schmechel", "PPC", "Medical", "Opportunity", "Kevin Fulton", "Created 2026-12-09 / Recent conversion 2026-12-09", "2026-12-15 (Follow Up 2026-12-11, Sent To QA 2026-12-11, QA Manager Review then QA On Hold 2026-12-12, then Opportunity 2026-12-15)", "No readable QA manager note on the record...", "No DG re-approach note on this record.", ""],
];

const FLAGGED_RECORD_ID = "266590442141"; // Chris Varma - has a real AnalysisResult (Target Leads)

async function main() {
  let createdLeads = 0;
  let createdConversions = 0;
  let skippedExistingConversions = 0;

  for (const row of ROWS) {
    const [
      hubspotLink, firstName, lastName, source, , // sheetCategory (vendor/industry, e.g. "HR") is not stored anywhere
      hubspotLeadStatus, contactOwner, createConversionCol, opportunityDateCol,
      qaFeedback, dgNotes,
    ] = row;

    const recordId = recordIdFromUrl(hubspotLink);
    if (!recordId) {
      console.log(`SKIP - could not parse record id from ${hubspotLink}`);
      continue;
    }

    let lead = await prisma.lead.findUnique({ where: { hubspotRecordId: recordId } });

    if (!lead) {
      const narrative = `${opportunityDateCol || ""} ${qaFeedback || ""} ${dgNotes || ""}`;
      lead = await prisma.lead.create({
        data: {
          hubspotRecordId: recordId,
          firstName: cleanStr(firstName),
          lastName: cleanStr(lastName),
          hubspotUrl: hubspotLink,
          recentLeadSource: SOURCE_MAP[source] || cleanStr(source),
          contactOwner: cleanStr(contactOwner),
          category: guessCategory(narrative),
          stage: "Resolved",
          leadDate: extractLeadDate(createConversionCol),
        },
      });
      createdLeads++;
      console.log(`CREATED Lead ${recordId} (${firstName} ${lastName}) category=${lead.category}`);
    } else {
      console.log(`EXISTING Lead ${recordId} (${firstName} ${lastName}) - leaving fields untouched`);
    }

    const existingConversion = await prisma.conversion.findFirst({ where: { leadId: lead.id } });
    if (existingConversion) {
      skippedExistingConversions++;
      console.log(`SKIP - Conversion already exists for lead ${recordId}`);
      continue;
    }

    const convertedAt = extractConvertedAt(opportunityDateCol, createConversionCol) || new Date();
    const sourceType = recordId === FLAGGED_RECORD_ID ? "TargetLead" : "Direct";

    await prisma.conversion.create({
      data: {
        leadId: lead.id,
        sourceType,
        convertedAt,
        lifecycleStageAtConversion: cleanStr(hubspotLeadStatus),
      },
    });
    createdConversions++;
  }

  console.log("\n--- Summary ---");
  console.log(`New Lead rows created: ${createdLeads}`);
  console.log(`New Conversion rows created: ${createdConversions}`);
  console.log(`Skipped (Conversion already existed): ${skippedExistingConversions}`);

  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
