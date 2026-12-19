const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Resolves AlternateNumber rows stuck at the "PENDING_RESEARCH" placeholder.
//
// All 202 rows found at the time this ran were put through Apollo bulk people-match
// (waterfall phone enrichment, batches of <=10) and then GetLeads personal-email lookup
// as a fallback for the rows that had a real (non-SMS-placeholder) email. Every lookup
// returned zero phone numbers (0 credits consumed on every Apollo batch; GetLeads found
// only one partial profile with no phone - Tabitha Fortt via tabmd@aol.com).
//
// Excluded from Apollo matching as likely false positives (generic/shared email, no other
// signal), per the g@gmail.com -> "Kaution Og" precedent from the prior 271-lead batch:
//   - Sonia Dobson (dobsonteach@gmail.com) - Apollo matched her to an unrelated org
//     (Primatec Engineering / Recruitee, NL/Tunisia) by name collision only, no domain
//     correlation.
//   - "G" (cog4118@gmail.com) - single-letter name + generic gmail, not sent to Apollo.
// Neither produced a phone number regardless, so the exclusion didn't change the outcome.

const isSmsPlaceholder = (email) => /^\+?\d+@sms\.com$/i.test(email || '');

async function main() {
  const rows = await prisma.alternateNumber.findMany({
    where: { alternateNumber: 'PENDING_RESEARCH' },
    include: { lead: true },
  });

  let updated = 0;
  for (const row of rows) {
    const reason = isSmsPlaceholder(row.lead.email)
      ? 'original contact info insufficient (SMS-placeholder-only lead, no name/company signal for Apollo or GetLeads to match against).'
      : 'Apollo waterfall and GetLeads personal-email lookup both returned no phone number for this contact.';

    await prisma.alternateNumber.update({
      where: { id: row.id },
      data: {
        alternateNumber: 'NO_NUMBER_FOUND',
        source: 'Apollo+GetLeads',
        verificationStatus: 'No Number Found',
        researchRemark: `No alternate number found via Apollo or GetLeads — ${reason}`,
      },
    });
    await prisma.lead.update({
      where: { id: row.leadId },
      data: { stage: 'LeadNurturing' },
    });
    updated++;
  }
  console.log(`Updated ${updated} AlternateNumber rows + moved their leads to LeadNurturing.`);
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
