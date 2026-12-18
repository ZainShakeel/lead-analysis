const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// One-off migration: prepends the required "Re-approach: " prefix to every
// not-pushed VendorReengagement remark. An audit of all 43 confirmed the
// prior re-analysis pass (commit f3a1c5e) already produced accurate,
// concise, evidence-based content (clear single vendor picks, honest
// "No clear signal" for dead-end leads, specific pain points/employee
// counts) — so this only adds the prefix, it does not rewrite any content.
(async () => {
  const rows = await prisma.vendorReengagement.findMany({
    where: { notePushed: false },
    select: { id: true, remark: true },
  });

  let updated = 0;
  let alreadyPrefixed = 0;

  for (const row of rows) {
    if ((row.remark || '').startsWith('Re-approach: ')) {
      alreadyPrefixed++;
      continue;
    }
    await prisma.vendorReengagement.update({
      where: { id: row.id },
      data: { remark: `Re-approach: ${row.remark}` },
    });
    updated++;
  }

  console.log('Prefix added:', updated);
  console.log('Already prefixed (skipped):', alreadyPrefixed);
  await prisma.$disconnect();
})();
