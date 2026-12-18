// Second re-analysis pass on Target Leads "not pushed" rows (AnalysisResult).
// The first pass (scripts/reanalyze-target-leads-not-pushed.js, commit
// 4c31388) already re-read transcripts and wrote accurate, concrete remarks.
// This pass only:
//   1. Shortens `evidence` to a plain categorical tag ("Bogus Lead") where
//      it had been padded with extra explanatory text
//      ("Bogus Lead, no real disqualifying activity in notes" -> "Bogus Lead").
//   2. Adds the mandatory "Re-approach: " prefix to every remark that didn't
//      already have it.
// Remark content itself was spot-checked against HubSpot (contact records
// for Jonathan Miller, Anthony Purich, Merelee, Madan Kharel confirmed to
// match names/emails on file) and found accurate from the first pass, so
// remark bodies are not rewritten here.
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const EVIDENCE_REWRITES = {
  "Bogus Lead, no real disqualifying activity in notes": "Bogus Lead",
};

const PREFIX = "Re-approach: ";

async function main() {
  const rows = await prisma.analysisResult.findMany({
    where: { notePushed: false },
    include: { lead: true },
  });

  let evidenceShortened = 0;
  let prefixAdded = 0;

  for (const row of rows) {
    const newEvidence = EVIDENCE_REWRITES[row.evidence] ?? row.evidence;
    const newRemark = row.remark.startsWith(PREFIX) ? row.remark : PREFIX + row.remark;

    if (newEvidence === row.evidence && newRemark === row.remark) continue;

    if (newEvidence !== row.evidence) evidenceShortened++;
    if (newRemark !== row.remark) prefixAdded++;

    await prisma.analysisResult.update({
      where: { id: row.id },
      data: { evidence: newEvidence, remark: newRemark },
    });
  }

  console.log(`Total not-pushed rows: ${rows.length}`);
  console.log(`Evidence shortened: ${evidenceShortened}`);
  console.log(`Re-approach: prefix added: ${prefixAdded}`);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
