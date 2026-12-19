const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// Sourced directly from the "DG | Lead Analysis - Dec" Google Sheet's Conversion tab
// (21 rows), pasted verbatim by the user on 2026-12-19. Keyed by HubSpot record ID.
const ROWS = [
  {
    hsId: "259340322705",
    firstName: "Patrick",
    lastName: "",
    source: "PPC",
    category: "Legal Practice Management",
    contactOwner: "Craig Rodgers",
    vendor: "PracticePanther; MyCase",
    dgNote:
      'DG note posted 30 Nov by Zain: Re-approach: legal practice contact (1:02, 23 Nov), on how they manage cases: "emails, phone calls, text messages." Agreed to options (1:54). Lead was NQL when flagged; moved to Recon on 4 Dec.',
  },
  {
    hsId: "247687786841",
    firstName: "FREDERICK",
    lastName: "JOHNSON",
    source: "Channel Partner",
    category: "HR",
    contactOwner: "Henry Ross",
    vendor: "Paychex",
    dgNote: "Lead nuturing - Umer",
  },
  {
    hsId: "265075319319",
    firstName: "Wazir Ali Muhammad Al-Haqq",
    lastName: "",
    source: "PPC",
    category: "Legal Practice Management",
    contactOwner: "Simon Keller",
    vendor: "PracticePanther",
    dgNote:
      "DG note posted 30 Nov by Zain (before the lead was sent to QA the same day): Re-approach: Solo practitioner seeking an all-in-one legal PMS. Currently manual. No confirmed timeline. Requested information via email before scheduling a demo. Lead was NQL on 23 Nov.",
  },
  {
    hsId: "258758125077",
    firstName: "Marissa",
    lastName: "Willner",
    source: "Channel Partner",
    category: "HR",
    contactOwner: "Kane Fletcher",
    vendor: "BambooHR; Paylocity; Paycom; Absorb",
    dgNote:
      "Using Rippling; seeking affordable HR/payroll alternatives and an LMS for compliance training. Reapproach with competitive pricing. Timeline: 2–3 months.",
  },
  {
    hsId: "266590442141",
    firstName: "Chris",
    lastName: "Varma",
    source: "Channel Partner",
    category: "HR",
    contactOwner: "Kane Fletcher",
    vendor: "Absorb; Paycom; Paychex",
    dgNote:
      'DG note posted 3 Dec by Zain: Re-approach: Chris (1:09): "whatever you\'re going to send it to me, I\'ll forward it to my manager. If they\'re interested, they will reach back to you." Get the manager\'s name and line. Lead was NQL / Bogus Lead when flagged on 1 Dec; moved to Opportunity on 7 Dec.',
  },
  {
    hsId: "266008952892",
    firstName: "Adeola",
    lastName: "",
    source: "PPC",
    category: "Medical",
    contactOwner: "Emily Taylor",
    vendor: "Tebra; Elation",
    dgNote:
      "Flagged by DG on 28 Nov (November flagged sheet): Unapproved for Tebra/Elation because the agency is home care; push to a home care vendor on the checklist (e.g. AxisCare) if active. Lead stayed Unapproved until the SDR sent it to QA on 30 Nov and it became an Opportunity the same day (Saturday to Monday).",
  },
  {
    hsId: "262949587367",
    firstName: "Arnold Fosah",
    lastName: "",
    source: "SMS",
    category: "Medical",
    contactOwner: "Kevin Fulton",
    vendor: "RXNT",
    dgNote: "Pushed for VALANT",
  },
  {
    hsId: "245095137597",
    firstName: "Brandon",
    lastName: "Romo",
    source: "Channel Partner",
    category: "HR",
    contactOwner: "Mason Smith",
    vendor: "ADP; Paychex; BambooHR",
    dgNote:
      "No DG note on the record. Lead was Unapproved in Sept, re-opened on 24 Nov through a new form, then Sent To QA and Opportunity on 8 Dec.",
  },
  {
    hsId: "250420030746",
    firstName: "Yatin",
    lastName: "",
    source: "SMS",
    category: "Medical",
    contactOwner: "Emily Taylor",
    vendor: "Novadontics",
    dgNote: "Re-Approch Unapproved chunk - Aug to Nov Pushed",
  },
  {
    hsId: "241794645280",
    firstName: "Richa",
    lastName: "Dua",
    source: "Channel Partner",
    category: "HR",
    contactOwner: "Stephen Rodgers",
    vendor: "BambooHR; Asure; Isolved; Deel; Absorb",
    dgNote: "Re-Approch Unapproved chunk - Aug to Nov Pushed",
  },
  {
    hsId: "256914687827",
    firstName: "Anish",
    lastName: "Patel",
    source: "Channel Partner",
    category: "HR",
    contactOwner: "Vanessa Sterling",
    vendor: "Asure; Paycor; Isolved",
    dgNote: "Re-Approch Unapproved chunk - Aug to Nov Pushed",
  },
  {
    hsId: "256540537638",
    firstName: "Cody",
    lastName: "Parks",
    source: "Channel Partner",
    category: "LMS",
    contactOwner: "James Taylor",
    vendor: "Absorb; Paycom; Paycor",
    dgNote: "Re-Approch Unapproved chunk - Aug to Nov Pushed",
  },
  {
    hsId: "255104176209",
    firstName: "Ayesha",
    lastName: "Davenport",
    source: "Channel Partner",
    category: "HR",
    contactOwner: "Hannah Cole",
    vendor: "Paycom; Paycor; Paylocity",
    dgNote: "Re-Approch Unapproved chunk - Aug to Nov Pushed",
  },
  {
    hsId: "254550083498",
    firstName: "Brittany",
    lastName: "Wetklow",
    source: "PPC",
    category: "Medical",
    contactOwner: "Chris Thompson",
    vendor: "Nextgen; ModMed",
    dgNote: "Re-Approch Unapproved chunk - Aug to Nov Pushed",
  },
  {
    hsId: "253695428377",
    firstName: "Sutton",
    lastName: "Kanta",
    source: "Channel Partner",
    category: "HR",
    contactOwner: "Brian Foster",
    vendor: "Rippling",
    dgNote: "Re-Approch Unapproved chunk - Aug to Nov Pushed",
  },
  {
    hsId: "243976449828",
    firstName: "Abby",
    lastName: "Brown",
    source: "Channel Partner",
    category: "LMS",
    contactOwner: "Alex Kross",
    vendor: "Absorb; Paycom; Paycor",
    dgNote: "Re-Approch Unapproved chunk - Aug to Nov Pushed",
  },
  {
    hsId: "267193445133",
    firstName: "Lydia",
    lastName: "Kwon",
    source: "Channel Partner",
    category: "HR",
    contactOwner: "Thomas Miller",
    vendor: "Asure; BambooHR; Paylocity; Paycom",
    dgNote: null,
  },
  {
    hsId: "267856151125",
    firstName: "Michael",
    lastName: "",
    source: "PPC",
    category: "HR",
    contactOwner: "Grace Walker",
    vendor: "ADP",
    dgNote: null,
  },
  {
    hsId: "267576791092",
    firstName: "Lovae",
    lastName: "Castillo",
    source: "Channel Partner",
    category: "HR",
    contactOwner: "adrian ross",
    vendor: null,
    dgNote: "No DG re-approach note on this record.",
  },
  {
    hsId: "268962174485",
    firstName: "Donald",
    lastName: "Schmechel",
    source: "PPC",
    category: "Medical",
    contactOwner: "Kevin Fulton",
    vendor: null,
    dgNote: "No DG re-approach note on this record.",
  },
  {
    hsId: "74961822993",
    firstName: "Stephen",
    lastName: "Bordenkircher",
    source: "Channel Partner",
    category: "LMS",
    contactOwner: "Muqsit Haider Ali",
    vendor: null,
    dgNote: "No DG re-approach note on this record.",
    // Only row missing from the DB entirely — create its Lead + Conversion.
    convertedAt: new Date("2026-12-17T00:00:00Z"),
    lifecycleStage: "Recon",
    hubspotUrl: "https://app.hubspot.com/contacts/6107502/record/0-1/74961822993",
  },
];

async function main() {
  let updated = 0;
  let created = 0;
  let skipped = 0;

  for (const row of ROWS) {
    const lead = await prisma.lead.findFirst({ where: { hubspotRecordId: row.hsId } });

    if (lead) {
      const conversion = await prisma.conversion.findFirst({ where: { leadId: lead.id } });
      if (conversion) {
        await prisma.conversion.update({
          where: { id: conversion.id },
          data: { vendor: row.vendor, dgNote: row.dgNote },
        });
        updated++;
      } else {
        console.log(`No Conversion row for existing lead ${row.firstName} ${row.lastName} (${row.hsId}) — skipping.`);
        skipped++;
      }
      continue;
    }

    if (!row.convertedAt) {
      console.log(`No Lead found for ${row.firstName} ${row.lastName} (${row.hsId}) and no creation data provided — skipping.`);
      skipped++;
      continue;
    }

    const newLead = await prisma.lead.create({
      data: {
        hubspotRecordId: row.hsId,
        firstName: row.firstName,
        lastName: row.lastName || null,
        category: "Unapproved",
        stage: "Resolved",
        recentLeadSource: row.source,
        vendorCategory: row.category,
        contactOwner: row.contactOwner,
        hubspotUrl: row.hubspotUrl,
        firstSeenDate: row.convertedAt,
      },
    });

    await prisma.conversion.create({
      data: {
        leadId: newLead.id,
        sourceType: "Direct",
        convertedAt: row.convertedAt,
        lifecycleStageAtConversion: row.lifecycleStage,
        vendor: row.vendor,
        dgNote: row.dgNote,
      },
    });
    created++;
    console.log(`Created Lead + Conversion for ${row.firstName} ${row.lastName} (${row.hsId}).`);
  }

  console.log(`\nDone. Updated: ${updated}, Created: ${created}, Skipped: ${skipped}, Total rows processed: ${ROWS.length}.`);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
