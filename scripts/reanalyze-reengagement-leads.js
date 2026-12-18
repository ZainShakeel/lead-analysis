// One-off migration: re-analyze all VendorReengagement (Re-Engagement tab)
// rows against their actual HubSpot call transcripts/notes/emails. Many
// suggestedVendor values were stale, hedged multi-option lists (e.g. "RXNT,
// Insync, Nextgen, Bizmatics, AdvancedMD" or "ADP (after a live call); Rippling
// if 10+ staff") or simply "Not stated"/"None". This script replaces them with
// one clear vendor pick (two only where the transcript shows a genuine tie)
// and a short, concrete remark describing the lead's actual need/pain point,
// based only on what HubSpot communications actually say. Leads with no real
// conversation on record (voicemail/IVR/phone-tree only) are marked as such
// rather than guessed. Run once (2026-12-18) against all 43 rows, all of
// which had notePushed: false.
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const UPDATES = [
  {
    id: "cmxr9u7yr02ukyqdlcggx07fg", // ER Holistic Therapy
    suggestedVendor: "Charm EHR",
    remark: "Solo naturopathic/primary-care provider going live in ~2 months; needs telehealth, custom chart templates, intake/consent forms, and in-EHR cash-pay collection. No billing/claims needed. Rejected Athena (used it before, disliked UX); also comparing RXNT, AdvancedMD, Elation.",
    employeeCount: "1",
  },
  {
    id: "cmxr9u9c102umyqdl78f6ww3e", // Francisco Gotay
    suggestedVendor: "Deel",
    remark: "Owns 2 senior-care businesses in Puerto Rico, 10-15 employees, needs payroll only, urgent (next run is the 15th). ADP/Paychex don't cover Puerto Rico; rep explicitly recommended Deel instead.",
    employeeCount: "10-15",
  },
  {
    id: "cmxr9ub1r02uoyqdl0driv4hn", // Kira
    suggestedVendor: "Charm EHR",
    remark: "Solo naturopathic provider switching from Cerbo/Epic for better pricing; needs lab integration (LabCorp), Fullscript supplement ordering, secure messaging, and automated scheduling. Not interested in billing. ~3 month timeline.",
    employeeCount: null,
  },
  {
    id: "cmxr9tmu002tpyqdled90jvx9", // Deidre Davis
    suggestedVendor: "No clear signal",
    remark: "No real conversation on record - calls to Hope Community Charter School are voicemail-only or unreadable transcription artifacts. Original need (VA/staffing-related) not confirmed in any transcript.",
    employeeCount: null,
  },
  {
    id: "cmxr9tpkx02ttyqdl0f87urq7", // Stephanie Pritchard
    suggestedVendor: "Gusto",
    remark: "Gina's Cafe owner; email thread confirms she requested Gusto pricing and rescheduled a call for it. Call recordings on file are corrupted/unreadable, so ADP/Rippling were never actually discussed with her.",
    employeeCount: null,
  },
  {
    id: "cmxr9tsny02tyyqdlb7kk4l9q", // Megan Connelly
    suggestedVendor: "CorEMR",
    remark: "Alternatives Inc. requested CorEMR pricing by email. No live call captured yet - only voicemails and the pricing email exist on record.",
    employeeCount: null,
  },
  {
    id: "cmxr9tu1g02u1yqdl9vge77qn", // Bob Lemelin
    suggestedVendor: "No clear signal",
    remark: "Lexxiom, Inc. (legal, 50 employees) - only a call-log entry on file, no actual conversation transcript. Original Filevine/PracticePanther suggestion has no transcript support.",
    employeeCount: "50",
  },
  {
    id: "cmxr9tw5u02u3yqdlckp0aeqo", // Wilson Boynton
    suggestedVendor: "No clear signal",
    remark: "No communications found on record for this contact (raacomposites.com, 6 employees) despite repeated search attempts.",
    employeeCount: "6",
  },
  {
    id: "cmxr9tz9602u7yqdleqdhwaa6", // Erin Stidham
    suggestedVendor: "Healthie EHR",
    remark: "Creekside Counseling Center originally requested Healthie EHR pricing by email; rep looped in several comparison EHRs but no live call confirming a final pick is on record.",
    employeeCount: null,
  },
  {
    id: "cmxr9u0nd02u9yqdlmp9agen2", // Millie
    suggestedVendor: "Sessions Health",
    remark: "The Stable Mind (mental health/LCSW) requested Sessions Health EMR pricing; only a voicemail is on record, no live conversation with requirements yet.",
    employeeCount: null,
  },
  {
    id: "cmxr9u20l02ucyqdlnt0zvukn", // PacGenomics Inglewood
    suggestedVendor: "No clear signal",
    remark: "No communications found on record for this contact despite repeated search attempts.",
    employeeCount: null,
  },
  {
    id: "cmxr9u3ec02ueyqdlsisaaf19", // Jason
    suggestedVendor: "Gusto",
    remark: "Podiatry practice, 5 employees, needs payroll/taxes plus time tracking. Previously used Paychex, cost-sensitive, Gusto demo booked, target go-live Feb 1.",
    employeeCount: "5",
  },
  {
    id: "cmxr9u64y02uiyqdl3yu921vy", // Tyler Cooper
    suggestedVendor: "No clear signal",
    remark: "No communications found on record for this contact beyond a missed-call log entry.",
    employeeCount: null,
  },
  {
    id: "cmxr9ucf902uqyqdlokct2hf0", // Omar Kamara
    suggestedVendor: "No clear signal",
    remark: "No communications found on record for this contact - only unanswered outbound call log entries.",
    employeeCount: null,
  },
  {
    id: "cmxr9uhyu02uyyqdlu93t1idy", // Amy Nelson
    suggestedVendor: "APS Payroll",
    remark: "Ulrich and Associates (CPA firm, ~10-13 staff) needs after-the-fact payroll processing and quarterly tax filing with no duplicate data entry. Explicitly rejected ADP, Paychex, and BambooHR; comparing APS Payroll, Paylocity, and Asure. Timeline under 1 month.",
    employeeCount: "10",
  },
  {
    id: "cmxr9udtb02usyqdlbfri6yzr", // Alicia Chico
    suggestedVendor: "No clear signal",
    remark: "Begg Law Firm - only an automated phone-tree greeting reached, no substantive conversation captured.",
    employeeCount: "9",
  },
  {
    id: "cmxr9ujce02v0yqdlailxqolk", // Jeff Chestnut
    suggestedVendor: "ADP",
    remark: "No live transcript found beyond the original ADP/Paychex payroll pricing request; keeping ADP as the single lead option pending further contact.",
    employeeCount: "8",
  },
  {
    id: "cmxr9uldn02v2yqdl8g2y2nij", // Ben Stigler
    suggestedVendor: "TimeSolve",
    remark: "Concord Crest Real Estate consultant team needs automated billable-hours tracking; currently on QuickBooks, finds it cumbersome. Rep discussed TimeSolve ($30-40/mo) vs Paychex as the actual comparison - wants a trial, ready to start immediately.",
    employeeCount: null,
  },
  {
    id: "cmxr9upgs02v6yqdlcagyjr39", // Genet
    suggestedVendor: "Odoo",
    remark: "Omega LLC (Airbnb/short-term rental property management) needs accounting that tags income/expenses per-property and per-contractor (1099s), not just basic bookkeeping - explored several real-estate-specific tools with no exact fit. Rep positioned Odoo as the closest bundled option, though it may not fully match her per-property tagging needs. Decision within 30 days.",
    employeeCount: "50",
  },
  {
    id: "cmxr9uquk02v8yqdli7ouuyoz", // Pantea Pahlavan
    suggestedVendor: "Charm EHR",
    remark: "Solo OBGYN, already fired Athena Health over poor support/billing, wants to implement ASAP. Explicitly rejected AdvancedMD/Tebra alternatives - demo scheduled directly for Charm EHR.",
    employeeCount: null,
  },
  {
    id: "cmxr9us8502vayqdln0lr3w83", // kenneth jones
    suggestedVendor: "Wave",
    remark: "Lawn care company, 3 employees, wants one integrated system for basic bookkeeping/invoicing (QuickBooks-like, simpler) plus payroll in a single app. Already has ADP and explicitly doesn't want a second system - comparing Wave vs Paychex as the all-in-one option.",
    employeeCount: "3",
  },
  {
    id: "cmxr9uuyw02veyqdlhx05vya9", // Anjali
    suggestedVendor: "RXNT",
    remark: "Multi-specialty billing company plus her own practice (3-4 providers). Explicitly excluded Athena (clients complained about pricing) and ruled out Practice Fusion (no billing module). Chose RXNT over MDLand for the lower $120/mo price point - follow-up call scheduled.",
    employeeCount: null,
  },
  {
    id: "cmxr9tkry02tnyqdlhn64nc4q", // Alexandria Zawaideh-Seman
    suggestedVendor: "OptiMantra",
    remark: "Gammons Wellness & Dermatology requested OptiMantra EHR pricing; rep also sent RXNT/ModMed/Nextech/Criterions as comparisons but no live call confirming a final pick is on record yet.",
    employeeCount: "2",
  },
  {
    id: "cmxr9to7g02tryqdlnjqha2jq", // Ana Davenport
    suggestedVendor: "No clear signal",
    remark: "Badger CPA - every call reached only the firm's automated phone directory/voicemail, no live conversation captured.",
    employeeCount: "52",
  },
  {
    id: "cmxr9tqyc02tvyqdlwj6z1stc", // Vanessa White
    suggestedVendor: "RXNT",
    remark: "iCare WLA (weight loss/aesthetics/IV/Botox, cash-pay, solo provider) needs lab integration and e-prescribing. Frustrated with Tebra's rising prices and slow support; rejected Athena (too expensive) and AestheticsPro (no lab integration). Chose RXNT for multi-specialty fit; Advanced Data Systems sent as the aesthetics-specific comparison. Follow-up call scheduled.",
    employeeCount: null,
  },
  {
    id: "cmxr9txj802u5yqdlybsws9gk", // RonDanielle
    suggestedVendor: "No clear signal",
    remark: "No usable conversation found on record beyond the original RXNT pricing request.",
    employeeCount: null,
  },
  {
    id: "cmxr9v0sw02vmyqdl8v40yumx", // Waldo fenner
    suggestedVendor: "No clear signal",
    remark: "Confirmed interest in a legal practice management platform (spoke to rep about receiving details) but the call cut off before feature requirements were captured.",
    employeeCount: null,
  },
  {
    id: "cmxr9v26g02voyqdl09vrb7wq", // Amin yassin
    suggestedVendor: "No clear signal",
    remark: "No usable conversation found on record beyond the original AdvancedMD/RevuSys pricing request.",
    employeeCount: null,
  },
  {
    id: "cmxr9v4x902vsyqdlca74xod0", // Cristi Leathers Walker
    suggestedVendor: "Sessions Health",
    remark: "Solo part-time psychotherapist, insurance billing via a hired biller, budget-conscious. Already decided to stay with Sessions Health ($50-100/mo) after evaluating and rejecting RXNT as too expensive. Also exploring Paychex/ADP separately for her own business's taxes.",
    employeeCount: "1",
  },
  {
    id: "cmxr9v6au02vuyqdlupqzm5p0", // Belal Atassi
    suggestedVendor: "No clear signal",
    remark: "No real conversation on record - every call reached voicemail/IVR; rep mentioned an HR/payroll system inquiry in a voicemail but no actual discussion of requirements exists.",
    employeeCount: null,
  },
  {
    id: "cmxr9v95802vyyqdlfb12a7s4", // Donald Schmechel
    suggestedVendor: "No clear signal",
    remark: "Only unanswered voicemails and generic eClinicalWorks follow-up emails on record - no live conversation about requirements.",
    employeeCount: "1",
  },
  {
    id: "cmxr9vapk02w0yqdlxf2wdg3d", // Vanessa DeMito
    suggestedVendor: "No clear signal",
    remark: "Family nurse practitioner - only a voicemail and an email-address note on record, no requirements conversation captured.",
    employeeCount: null,
  },
  {
    id: "cmxr9vcf402w2yqdlyz3z71z7", // Denise Hardy
    suggestedVendor: "No clear signal",
    remark: "EHR/EMR demo request on file, but every call was intercepted by a gatekeeper/voicemail - no direct conversation with the prospect.",
    employeeCount: null,
  },
  {
    id: "cmxr9u4rs02ugyqdlgxd02ima", // Dalton Monteiro
    suggestedVendor: "ClickMaint",
    remark: "Acumed LLC (medical device manufacturing, 2 facilities, ~150+ production assets) needs a CMMS with automated PM alerts via email/SMS and spare-parts inventory control, integrated with Ignition and SAP. Declined any ERP replacement. Comparing ClickMaint, eMaint, and Limble; follow-up scheduled week of Dec 16-17.",
    employeeCount: "200+",
  },
  {
    id: "cmxr9uf6q02uuyqdlhp9aajlw", // Cory Seegmiller
    suggestedVendor: "No clear signal",
    remark: "Weight-loss/med-spa practice, 10+ providers, wants full-featured EHR with lab integration and multi-clinic inventory control, currently on Zenoti. Only a brief intake note on file, no live call confirming specifics.",
    employeeCount: "10+",
  },
  {
    id: "cmxr9ugke02uwyqdlkgrd4ene", // Rona Bergeron
    suggestedVendor: "No clear signal",
    remark: "Indigenous-owned financial/credit-union business, 42 employees, already deep in a Rippling vs. Employment Hero evaluation with pricing in hand. Explicitly reluctant to restart evaluation for an unfamiliar vendor (Deel); decision expected within 2 weeks, so unlikely to switch direction now.",
    employeeCount: "42",
  },
  {
    id: "cmxr9unk002v4yqdlmmxv53pj", // Davida Brown
    suggestedVendor: "Charm EHR",
    remark: "Kinfolk Wellness Consulting - solo naturopathic/primary-care startup, cash-pay, going live within 2 months. Needs telehealth, custom templates, and intake/consent forms. Explicitly rejected Athena ('hated it') and declined payroll twice (solo, no employees yet). Comparing Charm, RXNT, AdvancedMD, and Elation.",
    employeeCount: "1",
  },
  {
    id: "cmxr9utlm02vcyqdlml9v519s", // Randall
    suggestedVendor: "QuickBooks Time",
    remark: "Magdeburg Systems & Design (manufacturing), 2 hourly employees need simple clock-in/clock-out with automatic hour calculation. Transitioning payroll from Patriot to QuickBooks Payroll on Jan 1 - wants QuickBooks Time for native integration over Paychex HR. Demo scheduled Dec 21.",
    employeeCount: "2",
  },
  {
    id: "cmxr9uwca02vgyqdl7oitvlnm", // Neda
    suggestedVendor: "Patriot Payroll",
    remark: "Dorafshani Accountancy - needs to self-manage payroll for her own firm and 5-7 client businesses (~8 employees total) on an as-needed/quarterly basis. Explicitly rejected ADP and Paychex because reps must run payroll on her behalf; needs direct control. Starting January.",
    employeeCount: "8",
  },
  {
    id: "cmxr9uxpr02viyqdlo7ht0ymd", // Monica
    suggestedVendor: "Clockify",
    remark: "Modern Intelligent Systems - needs simple clock-in/clock-out time tracking for 7 outsourced contractors in Colombia to verify reported hours (concerned about over-billing). Privacy-sensitive, admin-only access required. Comparing Clockify vs. Paychex HR; demo follow-up scheduled Dec 17, 2pm, pending her manager's approval.",
    employeeCount: "7",
  },
  {
    id: "cmxr9uzfi02vkyqdl9usxhe0o", // Elizabeth Tudor LCSW
    suggestedVendor: "TherapyNotes",
    remark: "Solo, partially-retired mental health practice, hard budget cap of $70/month, wants EHR-only with no billing component. Rejected AdvancedMD/RXNT/TherapyNotes-with-billing as too costly; currently on MyClientsPlus. Demo scheduled Monday 7:30am Mountain.",
    employeeCount: "1",
  },
  {
    id: "cmxr9v3jt02vqyqdl7eov272n", // Lynn Button
    suggestedVendor: "Wave",
    remark: "Agri-IQ (LLC, no employees) pays ~6 independent 1099 contractors hourly; wants simple payroll/1099 tracking, no tax filing needed (accountant handles that). Comparing Wave vs. Paychex; QuickBooks is her fallback. Implementation in 30-40 days.",
    employeeCount: "0",
  },
  {
    id: "cmxr9v7rt02vwyqdlokaf7o29", // Raymer Sale
    suggestedVendor: "Asure",
    remark: "E2E Resources (CEO) runs payroll/HR/onboarding services for 25 client companies (~250 employees total, currently manual). Explicitly rejected ADP, Paychex, Paycom, and ProLiant as direct competitors; interested specifically in Asure's AI-automation capabilities. Busy until after Christmas; 1-3 month evaluation.",
    employeeCount: "3",
  },
];

async function main() {
  let updated = 0;
  let skipped = 0;

  for (const u of UPDATES) {
    const row = await prisma.vendorReengagement.findUnique({ where: { id: u.id } });
    if (!row) {
      console.log(`SKIP (not found): ${u.id}`);
      skipped++;
      continue;
    }
    if (row.notePushed) {
      console.log(`SKIP (already pushed): ${u.id}`);
      skipped++;
      continue;
    }

    await prisma.vendorReengagement.update({
      where: { id: u.id },
      data: {
        suggestedVendor: u.suggestedVendor,
        remark: u.remark,
        ...(u.employeeCount !== null ? { employeeCount: u.employeeCount } : {}),
      },
    });
    updated++;
  }

  console.log(`\nUpdated: ${updated}, Skipped: ${skipped}, Total in list: ${UPDATES.length}`);
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
