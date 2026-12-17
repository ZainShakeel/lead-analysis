// One-off migration: Target Leads must only contain NI/NQL leads where a
// real conversation happened (re-approach worth trying). Leads whose
// evidence/remark show no real conversation (hang up, wrong number,
// unresponsive, voicemail, disconnected, etc.) belong in Alternative
// Numbers instead, to have an alternate number researched. This script
// classifies all existing AnalysisResult (Target Leads) rows by keyword
// match against their evidence+remark text, moves matches to an
// AlternateNumber row + AlternativeNumbers stage, and deletes the old
// AnalysisResult row. Already-run once (2026-12-18): moved 271 of 443,
// 172 remained genuine re-approach candidates (real two-way conversation
// quoted in remark), 21 were skipped because they already had an
// AlternateNumber row from a prior analysis pass.
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const KEYWORDS = [
  "unresponsive", "wrong number", "hung up", "hang up", "hangup",
  "no answer", "voicemail", "disconnected", "invalid number",
  "bad number", "not in service", "no response", "did not answer",
  "no pickup", "not reachable", "unreachable",
];

function extractAltNumber(text) {
  const m = (text || "").match(/(?:new number|number updated!?)\s*:?\s*(\+?\d[\d\s().-]{7,}\d)/i);
  return m ? m[1].trim() : null;
}

async function main() {
  const results = await prisma.analysisResult.findMany({ include: { lead: true } });

  let moved = 0;
  let skippedExistingAlt = 0;
  const examples = [];

  for (const r of results) {
    const text = `${r.evidence || ""} ${r.remark || ""}`;
    const lower = text.toLowerCase();
    const hit = KEYWORDS.find((k) => lower.includes(k));
    if (!hit) continue;

    const existingAlt = await prisma.alternateNumber.findUnique({ where: { leadId: r.leadId } });
    if (existingAlt) {
      skippedExistingAlt++;
      continue;
    }

    const altNum = extractAltNumber(r.remark) || extractAltNumber(r.evidence);

    await prisma.alternateNumber.create({
      data: {
        leadId: r.leadId,
        originalNumber: r.lead.phone,
        alternateNumber: altNum || "PENDING_RESEARCH",
        source: altNum ? "GetLeads" : "Apollo",
        verificationStatus: altNum ? "Found in prior analysis (migrated)" : "Needs research",
        researchRemark: r.remark || "",
      },
    });

    await prisma.analysisResult.delete({ where: { id: r.id } });
    await prisma.lead.update({ where: { id: r.leadId }, data: { stage: "AlternativeNumbers" } });

    moved++;
    if (examples.length < 6) {
      examples.push({ name: `${r.lead.firstName} ${r.lead.lastName}`, hit, evidence: r.evidence, altNum });
    }
  }

  console.log("Moved from Target Leads to Alternative Numbers:", moved);
  console.log("Skipped (already had AlternateNumber row):", skippedExistingAlt);
  console.log(JSON.stringify(examples, null, 2));
  console.log("Remaining Target Leads (AnalysisResult rows):", await prisma.analysisResult.count());

  await prisma.$disconnect();
}

main();
