// One-off fix: reformat AlternateNumber.researchRemark to the exact HubSpot
// mention-note format the user specified for the Alternative Numbers push:
//   "@{Contact Owner} Number updated! {alternate number} @Umer Faraz @Khawaja Muhammad Yussaf"
//
// Historical rows (from scripts/migrate-sheet-data.js) were populated with
// the raw free-text "Status" column from the old sheet instead. Only rows
// that have NOT already been pushed (notePushed=false) are touched — the 54
// rows already marked notePushed=true were historically posted to HubSpot in
// whatever format was live at the time, so rewriting their displayed text
// now would not match what's actually in HubSpot and could be confusing.
//
// Usage: node scripts/reformat-alt-number-notes.js

const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

function buildNote(contactOwner, alternateNumber) {
  const ownerMention = contactOwner ? `@${contactOwner}` : "@Contact Owner";
  return `${ownerMention} Number updated! ${alternateNumber} @Umer Faraz @Khawaja Muhammad Yussaf`;
}

async function main() {
  const rows = await prisma.alternateNumber.findMany({
    where: { notePushed: false },
    include: { lead: true },
  });

  let updated = 0;
  for (const row of rows) {
    const note = buildNote(row.lead.contactOwner, row.alternateNumber);
    await prisma.alternateNumber.update({
      where: { id: row.id },
      data: { researchRemark: note },
    });
    updated++;
  }

  const skipped = await prisma.alternateNumber.count({ where: { notePushed: true } });

  console.log(`[ReformatAltNumberNotes] updated=${updated} left_alone(already_pushed)=${skipped}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
