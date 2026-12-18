const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// Shorten verbose/prefixed evidence tags to clean short categorical labels.
// Strips "NI / " / "NQL / " prefixes (redundant with lead.category) and the
// verbose ", no real disqualifying activity in notes" padding.
function shortenEvidence(evidence) {
  let e = evidence.replace(/^(NI|NQL)\s*\/\s*/, "");
  e = e.replace(/,?\s*no real disqualifying activity in notes\.?/i, "");
  return e.trim();
}

// Remarks that transcript review found to be inaccurate/misleading.
// Corrected to reflect what the HubSpot call/note history actually shows.
const FIXES = {
  "cmxr9snoy02shyqdljwc5p40m": { // Tracy Proffitt
    remark: "Second call (Dec 10) reached her live — she said \"No, we don't do any of that\" / \"we're not [evaluating HR software]\". Explicit decline, not an unanswered call. Low priority, do not re-approach.",
  },
  "cmxr9sqk502slyqdl87mci7c4": { // Amanda Hopkins
    remark: "Already has a payroll system (~58 employees, Elko Motor Company). Said \"How about you just either send me the email or we're not interested. Thank you.\" Soft decline/irritation, not ongoing positive engagement. Low priority.",
  },
  "cmxr9e2qz029pyqdlxmezwt44": { // Gary E. Scalabrini
    remark: "Construction attorney. Said directly \"I'm not the person to talk to about this. Send me the email and I will forward it on to the person that is most responsible.\" He is declining to be the contact, not just busy. A HubSpot note dated 2026-12-16 already reflects this. Do not call back expecting him to decide.",
  },
  "cmxr9e5sg029tyqdlnjva9qm6": { // Anthony Purich
    remark: "Skeptical/defensive on the call: \"I don't believe I talked to anyone... I'm not going to share any information with you until you do so [send a form].\" Not open — cautious and low-trust. Software Finder needs to send him a form before he'll engage further.",
  },
  "cmxr9sw1s02styqdlzx8wz0lk": { // Lexi Jackson
    remark: "Reached live at PKG Contracting — said \"We're actually not interested in anything right now, but thank you.\" Explicit decline, not a hold/no-decline situation. Low priority, do not re-approach.",
  },
};

async function main() {
  const rows = await prisma.analysisResult.findMany({
    where: { notePushed: false, pushRequestedAt: null, lead: { stage: "TargetLeads" } },
    include: { lead: { select: { category: true, firstName: true, lastName: true } } },
  });

  console.log(`Processing ${rows.length} not-pushed Target Leads rows...`);

  let evidenceUpdated = 0;
  let remarkUpdated = 0;

  for (const row of rows) {
    const newEvidence = shortenEvidence(row.evidence);
    const fix = FIXES[row.id];

    const data = {};
    if (newEvidence !== row.evidence) {
      data.evidence = newEvidence;
    }
    if (fix) {
      data.remark = fix.remark;
    }

    if (Object.keys(data).length > 0) {
      await prisma.analysisResult.update({ where: { id: row.id }, data });
      if (data.evidence) evidenceUpdated++;
      if (data.remark) remarkUpdated++;
      console.log(`Updated ${row.lead.firstName} ${row.lead.lastName ?? ""}: ${Object.keys(data).join(", ")}`);
    }
  }

  console.log(`\nDone. Evidence shortened: ${evidenceUpdated}. Remarks corrected: ${remarkUpdated}.`);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
