// One-off enrichment: populate VendorReengagement.employeeCount and
// .painPoints for the 43 existing rows (both were null for all of them).
//
// employeeCount: sourced from HubSpot's own `contact_employee_count`
// property where it was already populated by an SDR/form (19 of 43).
// Apollo org-enrichment was intentionally NOT used here — Apollo's bulk
// enrichment tool requires per-call user cost confirmation before spending
// credits, which this one-off script (run outside an interactive turn)
// cannot obtain, so the remaining 24 leads are left null rather than
// guessing or spending credits without consent.
//
// painPoints: distinct from `originalVendorReason` (which is just the
// short QA category label, e.g. "Vendor Issue: verify other vendor").
// Written by hand from each lead's `sdrQaNotes` text (the real call
// evidence/quotes already on file) to capture the actual reason the
// original vendor pitch didn't fit — kept short and vendor-pitch-neutral.
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const DATA = [
  { hubspotRecordId: "266969121568", employeeCount: "2", painPoints: "Dermatology practice (3 providers) wants EMR/PM within a month but has no virtual assistant for the pitched vendors (RXNT, Nextech) and it's unclear if she's open to other options." },
  { hubspotRecordId: "266562083868", employeeCount: "30", painPoints: "No virtual assistant available for the pitched vendor; prospect explicitly declined Paychex as an alternative." },
  { hubspotRecordId: "266643148948", employeeCount: "52", painPoints: "Unclear whether payroll is needed for internal staff or for client businesses — no pain point was ever confirmed, so ADP/Paychex/Top Echelon couldn't be properly matched." },
  { hubspotRecordId: "266968431969", employeeCount: null, painPoints: "Owner (6-12 staff) is on Paychex with payroll inaccuracies and wants to switch within 2 months, but 9 call attempts all went to voicemail — ADP was ruled out only because she's non-voice, not confirmed unfit." },
  { hubspotRecordId: "253665178419", employeeCount: null, painPoints: "Cash-pay weight-loss/aesthetics practice leaving Tebra over repeated price increases; needs labs + e-prescribing support that the original vendor didn't fit for this specialty." },
  { hubspotRecordId: "267195298307", employeeCount: null, painPoints: "Practice size suggests Ease Health (25+ providers) or BH REV (billing-only) fits better than the originally pitched vendor — no live call on record to confirm." },
  { hubspotRecordId: "266372411756", employeeCount: "50", painPoints: "Flagged for re-approach pending vendor verification (Filevine/PracticePanther) — no live call evidence on file yet." },
  { hubspotRecordId: "266843786257", employeeCount: "6", painPoints: "CEO wants applicant screening/recruiting tools but runs HR from a physical binder; only 3 full-time staff, below Deel's 10-employee minimum, so needs a small-team HR/recruiting vendor instead." },
  { hubspotRecordId: "267030031707", employeeCount: null, painPoints: "Solo provider wants dictation/SOAP-note generation plus billing, but sees nursing-home patients — RXNT doesn't cover inpatient settings, so the pitch didn't fit his actual care setting." },
  { hubspotRecordId: "267237194890", employeeCount: null, painPoints: "20-provider mental health practice on MyClientsPlus is open to switching in 2-6 months, but no virtual assistant was available for any of the 5 pitched EMR vendors." },
  { hubspotRecordId: "267279980689", employeeCount: null, painPoints: "Mainly interested in one specific vendor (SessionsHealth); unclear if open to alternatives and no virtual assistant was ever confirmed." },
  { hubspotRecordId: "266954569308", employeeCount: null, painPoints: "Re-approach scheduled for 2 months out; no live call evidence yet to confirm payroll needs against ADP/Paychex." },
  { hubspotRecordId: "267576072454", employeeCount: "5", painPoints: "Podiatry practice (5 employees) wants payroll/taxes/time-tracking at the lowest cost by Feb 1st; already tried and left both Gusto and ADP/Paychex, so needs an affordable alternative outside those three." },
  { hubspotRecordId: "267426241384", employeeCount: "913", painPoints: "Wants spare-parts inventory alerts by email/text for ~150 assets across two plants and is fully ready to buy, but ClickMaint doesn't support medical device manufacturing — needs a CMMS vendor that does." },
  { hubspotRecordId: "267418454080", employeeCount: null, painPoints: "Solo naturopathic doctor launching a new practice with a hard Jan 1st go-live date, needs e-prescribing/labs/billing and specifically wants Charm — holistic-medicine vendor fit needs verifying." },
  { hubspotRecordId: "267377563055", employeeCount: null, painPoints: "Weight-loss/med-spa lead was unapproved for Tebra; checklist shows Patient Now/Nextech/Aesthetics Pro accept Med Spa, but no live call (30s+) exists yet to confirm fit." },
  { hubspotRecordId: "268209977174", employeeCount: "33", painPoints: "Active buyer (42-staff credit union) needs ATS/performance-management/HRIS by February, but is already at reference stage directly with two other vendors (Rippling, Employment Hero) so those can't be re-pitched — needs Deel's international/EOR eligibility verified for a Canada-only HRIS case." },
  { hubspotRecordId: "268209142829", employeeCount: "13", painPoints: "CPA firm wants one combined after-the-fact payroll + accounting system to avoid double data entry; ADP, Paychex and BambooHR can't do after-the-fact payroll, and the only vendors that fit (Striven) are currently paused." },
  { hubspotRecordId: "268093090674", employeeCount: "9", painPoints: "4-person immigration/injury law firm doing mostly manual work and cost-sensitive, but the actual decision maker (the lawyer) was never reached on a call — need confirmed only secondhand through the office manager." },
  { hubspotRecordId: "223952730280", employeeCount: "8", painPoints: "CEO/sole decision-maker wants off his current PEO for lower cost and more scheduling control starting after New Year's; Deel (needs 10+ staff) and Justworks (excludes manufacturing) don't fit his 5-person manufacturing business." },
  { hubspotRecordId: "268253630889", employeeCount: null, painPoints: "Consulting team on QuickBooks wants automated billable-hour tracking by project for weekly billing, ready to start right away; was originally pitched payroll software (Paychex) by mistake — needs time/billing tools (BQE or Hubstaff) once team size is confirmed." },
  { hubspotRecordId: "270044477194", employeeCount: null, painPoints: "Solo naturopathic doctor going live within 2 months needs telehealth + custom charting with Fullscript supplement ordering; RXNT/AdvancedMD/Elation don't take naturopathy and Tebra was too expensive — no active checklist vendor currently covers this specialty." },
  { hubspotRecordId: "269903065883", employeeCount: "50", painPoints: "Family short-term-rental business (1-2 users) wants a QuickBooks replacement for accounting, deciding within days; payroll isn't needed so Paychex doesn't fit, and the one real-estate-friendly accounting vendor (Striven) is currently paused." },
  { hubspotRecordId: "264180124450", employeeCount: null, painPoints: "Solo OB/GYN with an urgent need — already fired her prior vendor (Athena) over billing problems — and only wants well-known names; ModMed/AllegianceMD were ruled out for not offering EMR+PM+RCM together." },
  { hubspotRecordId: "269671103029", employeeCount: "2", painPoints: "Small lawn-care business owner wants simple invoicing + payroll in one easy tool (already on ADP), not full payroll software; no active accounting vendor in the checklist fits this size/use case." },
  { hubspotRecordId: "269649137074", employeeCount: "2", painPoints: "Owner just needs a basic time clock for 2 hourly staff feeding into QuickBooks Payroll — Paychex HR doesn't fit (he's leaving Paychex already), and Hubstaff/TCP both require far more staff than he has." },
  { hubspotRecordId: "269595596085", employeeCount: null, painPoints: "Runs a multi-specialty medical billing company wanting a new system within 3 months from an established vendor; RXNT doesn't serve billing companies — Azalea Health could fit but provider count across her client practices needs confirming." },
  { hubspotRecordId: "269405420649", employeeCount: "2", painPoints: "Boutique accounting office owner needs to run payroll herself for her firm plus 5-7 client businesses starting January; ruled out ADP/Paychex because they won't let her self-administer payroll, and specifically wants Patriot Payroll, which isn't on the vendor checklist." },
  { hubspotRecordId: "269332220549", employeeCount: "7", painPoints: "Needs time tracking with screenshots for 7 outsourced contractors in Colombia; Paychex HR doesn't cover this, and Hubstaff (fits the need) requires 11+ staff — headcount still needs confirming." },
  { hubspotRecordId: "269047441072", employeeCount: null, painPoints: "Solo LCSW's longtime biller is retiring and she needs billing help (not payroll) set up before end of December; RXNT is over budget — Wise Medical Billing fits her size and specialty but she's also talking to TheraNest directly." },
  { hubspotRecordId: "269160363894", employeeCount: null, painPoints: "Solo attorney doing manual research wants an AI legal-research tool specifically, not the case-management software (PracticePanther) originally pitched — no vendor on the checklist currently covers legal research." },
  { hubspotRecordId: "269151439642", employeeCount: null, painPoints: "Independent imaging center (MRI/CT/ultrasound/X-ray) still on paper wants electronic scheduling and digital forms; AdvancedMD was ruled out by QA but the checklist actually lists a Radiology-only tier — needs specialist verification for outside-radiologist setups." },
  { hubspotRecordId: "267817933413", employeeCount: "1", painPoints: "Single-member LLC with no employees just wants to simplify payments to ~6 1099 contractors within 30-40 days — no payroll or tax filing needed, so Paychex (which requires a payroll use case) doesn't fit and no contractor-only payment vendor is on the checklist." },
  { hubspotRecordId: "260014939906", employeeCount: null, painPoints: "Solo part-time psychotherapist just signed with a competitor (Sessions Health) but is uneasy about undisclosed pricing and open to a change within 3-6 months — TheraNest fits her size/specialty if she hasn't fully committed yet." },
  { hubspotRecordId: "269487444142", employeeCount: null, painPoints: "UK care group (~50 staff) still fully paper-based wants to start with standalone payroll first, not the full HR suite (BambooHR) originally pitched; needs a UK-specific payroll-first vendor (The Access Group or Employment Hero) verified." },
  { hubspotRecordId: "268670183991", employeeCount: null, painPoints: "Runs payroll/HR services for 25 client accounts with only 3 internal staff and needs software his team can operate on clients' behalf; Asure declined him on its 10-employee minimum — needs confirmation whether client headcount (not internal staff) counts toward that minimum." },
  { hubspotRecordId: "268962174485", employeeCount: "1", painPoints: "Already has a current system and no pain point was ever captured on the call — unclear if he's even open to switching, so the pitched vendors (AdvancedMD/RXNT/ADSC) can't be properly matched yet." },
  { hubspotRecordId: "269646324542", employeeCount: null, painPoints: "Requirements were never actually asked during the consultation, so there's no documented need to match against the held vendors (AdvancedMD/Athena/Elation)." },
  { hubspotRecordId: "269664444175", employeeCount: null, painPoints: "Provider count, specialty and basic business details were never confirmed, and there's no practice website to verify independently — nothing concrete to match a vendor against yet." },
];

(async () => {
  let updated = 0;
  let skipped = 0;
  for (const d of DATA) {
    const lead = await prisma.lead.findUnique({ where: { hubspotRecordId: d.hubspotRecordId }, select: { id: true } });
    if (!lead) { skipped++; console.log("No Lead found for", d.hubspotRecordId); continue; }
    const result = await prisma.vendorReengagement.updateMany({
      where: { leadId: lead.id },
      data: { employeeCount: d.employeeCount, painPoints: d.painPoints },
    });
    if (result.count > 0) updated++;
    else { skipped++; console.log("No VendorReengagement row for lead", d.hubspotRecordId); }
  }
  console.log(`Updated ${updated} rows, skipped ${skipped}.`);

  const total = await prisma.vendorReengagement.count();
  const withCount = await prisma.vendorReengagement.count({ where: { employeeCount: { not: null } } });
  const withPain = await prisma.vendorReengagement.count({ where: { painPoints: { not: null } } });
  console.log(`Final: ${total} total rows, ${withCount} with employeeCount, ${withPain} with painPoints.`);
  await prisma.$disconnect();
})();
