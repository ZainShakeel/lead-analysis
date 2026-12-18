// One-off migration: Alternative Number research that concludes a lead has
// no findable number, or the only number found is DNC-listed (cannot
// legally be called), is a dead end for active phone outreach. These leads
// move to the LeadNurturing stage instead (a slower-cadence nurture track),
// rather than staying parked in Alternative Numbers forever. The
// AlternateNumber row is kept intact (not deleted) so the Lead Nurturing
// tab can show the reason (no number found vs. DNC) by joining through it.
// This is also the ongoing rule for any future Alternative Number research
// that concludes the same way — run again any time new rows land in those
// two verificationStatus states.
// First run (2026-12-18): moved 227 of 271 researched leads (198 no-number-
// found + 29 DNC), 44 remained in Alternative Numbers with a usable number.
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const candidates = await prisma.alternateNumber.findMany({
    where: {
      OR: [
        { verificationStatus: "No number found (Apollo + GetLeads)" },
        { verificationStatus: { contains: "DO NOT CALL" } },
      ],
    },
    include: { lead: { select: { id: true, stage: true } } },
  });

  let movedNoNumber = 0;
  let movedDnc = 0;
  let skippedAlready = 0;

  for (const row of candidates) {
    if (row.lead.stage === "LeadNurturing") {
      skippedAlready++;
      continue;
    }
    await prisma.lead.update({
      where: { id: row.lead.id },
      data: { stage: "LeadNurturing" },
    });
    if (row.verificationStatus.includes("DO NOT CALL")) movedDnc++;
    else movedNoNumber++;
  }

  console.log("Moved to LeadNurturing (no number found):", movedNoNumber);
  console.log("Moved to LeadNurturing (DNC):", movedDnc);
  console.log("Already in LeadNurturing, skipped:", skippedAlready);
  console.log("Total candidates inspected:", candidates.length);
  await prisma.$disconnect();
}

main();
