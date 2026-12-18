const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// Pain-point / employee-count / vendor-fit analysis for the 14 current
// QA On Hold leads, built from real HubSpot call transcripts, notes and
// emails (fetched via the HubSpot MCP connector). Where no real
// qualification conversation happened (voicemail-only, unanswered calls),
// employeeCount/painPoints/suggestedVendor are left null and the remark
// says so plainly rather than inventing detail.
const ANALYSIS = {
  "266562083868": { // Deidre Davis
    employeeCount: "~30",
    painPoints:
      "Single time clock is in a location inconvenient for some staff; needs punch times to forward automatically to payroll at period end.",
    suggestedVendor: "Jibble / Paychex",
    remark:
      "Education org, ~30 employees. Needs a simple time clock that forwards punch data to payroll — current single clock's location doesn't work for all staff. Wants it live within 30 days, cost is the main driver. Already quoted Jibble (time clock) and Paychex (cost-effective full option) for comparison.",
  },
  "266643148948": { // Ana Davenport
    employeeCount: "3 internal (serves ~30 client companies, 1-300 employees each)",
    painPoints:
      "Fragmented: different client companies use different HR/payroll systems (incl. iSolved), no centralized way to manage them across the practice.",
    suggestedVendor: "Top Echelon (ATS) + Paychex/ADP",
    remark:
      "Badger CPA — confirmed decision maker, 3 internal staff supporting ~30 client companies ranging 1-300 employees each on mismatched systems. Wants a cost-effective, centralized option (and an ATS for client hiring needs). 2-3 month review/implementation window. Quoted Top Echelon for ATS plus Paychex/ADP for payroll/time.",
  },
  "266767167016": { // Telietha
    employeeCount: null,
    painPoints: null,
    suggestedVendor: "Cerbo EMR (requested)",
    remark:
      "Requested a Cerbo EMR demo but never answered the qualification email and all outbound calls went unanswered — no practice details or pain points captured. No live contact yet.",
  },
  "266969121568": { // Alexandria Zawaideh-Seman
    employeeCount: null,
    painPoints: null,
    suggestedVendor: "OptiMantra / RXNT / ModMed / Nextech / Criterions (sent, unconfirmed)",
    remark:
      "Gammons Wellness & Dermatology. Sent EHR options (OptiMantra, RXNT, ModMed, Nextech, Criterions) three times by email with no acknowledgment; calls go to voicemail. No qualification conversation has happened.",
  },
  "267279980689": { // Millie Montgomery
    employeeCount: null,
    painPoints: null,
    suggestedVendor: "Sessions Health EMR (requested)",
    remark:
      "Millie Montgomery, LCSW at The Stable Mind Mental Health Services. Requested Sessions Health EMR pricing but only voicemail reached — no practice size or pain points on record.",
  },
  "267237194890": { // Erin Stidham
    employeeCount: "20 providers",
    painPoints:
      "Current EMR (MyClientsPlus) is converting to TheraNest with rising prices and a note-taking format she dislikes; needs better note-build tools, storage for retired clinicians' notes, and scanned-doc upload/attach to records.",
    suggestedVendor: "Healthie EHR / RXNT / InSync / NextGen / Bizmatics / AdvancedMD",
    remark:
      "Erin Stidham, LMFT/Clinical Director, Creekside Counseling (Redding, CA) — 20 providers. Pain point: forced migration from MyClientsPlus to TheraNest with higher cost and a note format she doesn't like; wants stronger note-building, retired-clinician note storage, and scanned-document attachment. No billing needed. 2-6 month timeframe, \"open within reason.\" Quoted Healthie plus 5 alternatives for comparison.",
  },
  "259425719621": { // Victoria
    employeeCount: null,
    painPoints:
      "Needs EMR specifically for clinical documentation and patient records (nursing/IV therapy templates, consent form storage) — currently runs Square for scheduling/payments and Microsoft 365 for the rest.",
    suggestedVendor: "Charm EHR / AestheticsPro",
    remark:
      "IV Drip Dynamics (IV therapy/infusion clinic). Wants an EMR for clinical documentation and patient records only — keeps Square for scheduling/payments and Microsoft 365 otherwise. Explicitly refused to discuss requirements by phone and asked for her detailed email to be answered directly; that email was never properly followed up on. Quoted Charm/AestheticsPro ($150-300/provider/month).",
  },
  "267410999619": { // Caroline Brigmon
    employeeCount: "5",
    painPoints:
      "No HR/payroll software in place at all today — fully manual, first time evaluating any option.",
    suggestedVendor: "ADP / Paychex",
    remark:
      "Caroline Brigmon, Director (confirmed decision maker), education/training org, 5 employees. Greenfield — no current software for payroll, taxes, or HR. Wants the full payroll + HR + ATS suite, ~1 month timeframe. Quoted ADP and Paychex; also open to a project-management/CRM tool.",
  },
  "267974512792": { // Joette Gillies Nelson
    employeeCount: null,
    painPoints: null,
    suggestedVendor: "Practice Fusion (requested)",
    remark:
      "Requested Practice Fusion pricing but never responded to the qualification outreach — every call went to voicemail. No practice details on record.",
  },
  "268962174485": { // Donald Schmechel
    employeeCount: null,
    painPoints: null,
    suggestedVendor: "eClinicalWorks (requested)",
    remark:
      "Requested eClinicalWorks pricing; every call attempt reached voicemail (one with a full mailbox) and the qualification email went unanswered. No practice details on record.",
  },
  "268114340132": { // Shane Hills
    employeeCount: "5 providers",
    painPoints:
      "Needs a billing/RCM clearinghouse specifically — not a full EMR replacement — that integrates with PracticeQ, which he already uses.",
    suggestedVendor: "Office Ally (clearinghouse) — Tebra/Compulink offered as alternatives",
    remark:
      "Shane Hills, Owner/Founder, MindBridge LLC (psychiatry, Lee's Summit MO) — 5 providers. Currently on AdvancedMD. Specifically wants Office Ally as an RCM/billing clearinghouse connected to PracticeQ, doing billing himself through the EMR rather than outsourcing it. 1-2 month timeframe. Tebra/Compulink quoted as alternatives (~3-8% of annual revenue).",
  },
  "267352122778": { // Kerry Sullins
    employeeCount: "~400",
    painPoints:
      "Currently uses SkillPoint for mandatory government/role-specific training (general HR, cybersecurity, role-specific) but hasn't evaluated its shortcomings yet. HR/payroll itself is already locked into a long-term contract (Tyler Munis) — not in market for that.",
    suggestedVendor: "Absorb LMS",
    remark:
      "Kerry Sullins, HR, City of Weatherford, TX (government) — ~400 employees. In-market for an LMS only (training/compliance), not HR/payroll — that's under a long-term Tyler Munis contract. Currently on SkillPoint, open to comparing. ~6 month exploration timeframe. Quoted Absorb LMS (~$13-15k/year).",
  },
  "269664444175": { // Denise Hardy
    employeeCount: "1 provider",
    painPoints: "No current EMR at all — needs basic EMR for patient care and billing.",
    suggestedVendor: "EHR demo requested (vendor not yet selected)",
    remark:
      "Group home, 1 provider, no EMR today. Wants basic EMR covering patient care and billing, 6-month timeframe. A brief intake note captured this; no live qualification call since — every attempt reached voicemail.",
  },
  "269646324542": { // Vanessa DeMito
    employeeCount: null,
    painPoints: null,
    suggestedVendor: null,
    remark:
      "Dr. April D'Amito, FNP. Only an email address and a voicemail-only call on record — no qualification conversation has happened, no practice details captured.",
  },
};

async function main() {
  const leads = await prisma.lead.findMany({
    where: { category: "QAOnHold" },
    select: { id: true, hubspotRecordId: true, firstName: true, lastName: true, leadDate: true },
  });

  console.log(`Found ${leads.length} QA On Hold leads.`);

  let created = 0;
  for (const lead of leads) {
    const analysis = ANALYSIS[lead.hubspotRecordId];
    if (!analysis) {
      console.warn(`No analysis prepared for ${lead.firstName} ${lead.lastName ?? ""} (${lead.hubspotRecordId}) — skipping.`);
      continue;
    }

    await prisma.qAOnHoldAnalysis.upsert({
      where: { leadId: lead.id },
      create: {
        leadId: lead.id,
        employeeCount: analysis.employeeCount,
        painPoints: analysis.painPoints,
        suggestedVendor: analysis.suggestedVendor,
        remark: analysis.remark,
        statusChangeDate: lead.leadDate,
      },
      update: {
        employeeCount: analysis.employeeCount,
        painPoints: analysis.painPoints,
        suggestedVendor: analysis.suggestedVendor,
        remark: analysis.remark,
      },
    });
    created++;
    console.log(`Wrote analysis for ${lead.firstName} ${lead.lastName ?? ""}`);
  }

  console.log(`\nDone. ${created}/${leads.length} QA On Hold leads now have analysis.`);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
