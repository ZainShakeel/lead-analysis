// One-time data migration: re-analyze all 35 "Not Pushed" Target Leads (AnalysisResult rows)
// per the Dec-18 audit spec Section 3A. Verdicts based on full HubSpot call-transcript review.
// Leads with genuinely invalid/unreachable contact info move to AlternateNumber (Section 3D)
// instead of staying in Target Leads with a re-approach remark.
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// id = AnalysisResult.id, remark = finalized short remark after transcript review
const REMARK_UPDATES = [
  { id: "cmxr9e027029lyqdlsazgthnu", remark: "Wants info by email first, not ready to talk live. Send email, call back in 2 weeks." },
  { id: "cmxr9e1fv029nyqdl0jvy8wa4", remark: "On Insperity, contract breaks in Feb, 6-9 month timeline. Call back in February." },
  { id: "cmxr9e2qz029pyqdlxmezwt44", remark: "Construction attorney, busy but engaged — confirmed email, asked for a later callback (not wrong contact). Call back ~5pm." },
  { id: "cmxr9e42f029ryqdl3lshjvvj", remark: "Works at Storis (an LMS/ERP vendor, not a buyer). Not the right contact." },
  { id: "cmxr9e5sg029tyqdlnjva9qm6", remark: "Doesn't recall the inquiry, open to a form first. Send form, call back in 1 week." },
  { id: "cmxr9e747029vyqdlu8q4vzia", remark: "Payroll Admin, 50-60 employees, multi-state, payroll currently outsourced, self-described influencer. Pitched vendor \"Deal\"; 6-month review timeline." },
  { id: "cmxr9e8fc029xyqdlevyile3d", remark: "Not the recommender — VP decides alone, won't connect us. Said 18-24 months out. Low near-term intent." },
  { id: "cmxr9e9qh029zyqdlhm1pu7dm", remark: "Extremely time-pressed across 6 calls, refuses to answer qualifying questions live. Email-only contact — send pricing, wait for her reply." },
  { id: "cmxr9eb1p02a1yqdlmhguvmig", remark: "Redirected us to HR@goodseedcdc.org — he is not the recommender for this org." },
  { id: "cmxr9n28y02ltyqdl1bo7g218", remark: "Confirmed his email; call cut short right after. Call back and qualify." },
  { id: "cmxr9n3nc02lvyqdl6lv17p86", remark: "Confused, language-barrier call about an unrelated payment dispute — no real software interest shown. Low value, call again to re-qualify." },
  { id: "cmxr9n9l902m3yqdlm42rztkc", remark: "Midwife, already using ClientCare ($80/mo). Explicitly declined — not cheaper, not worth switching. Low priority." },
  { id: "cmxr9nbq702m5yqdlci5xmwc8", remark: null, moveToAlternateNumbers: true, originalNumber: "+141636303", reason: "Phone number malformed (9 digits), no connected call on record." },
  { id: "cmxr9ni9v02mbyqdlnnaykecc", remark: "Demo booked Fri 9-10am. 5 employees now (10 target), wants Relias LMS, is the decision maker, ready to deploy ASAP. Strong, qualified — confirm demo." },
  { id: "cmxr9nmha02mhyqdlb69zdq6o", remark: "10-11 part-time employees, needs payroll+tax filing, wants to sign up within 1-2 weeks. Used Paychex/ADP before. Urgent — follow up." },
  { id: "cmxr9nuy202mryqdllwq6ip6k", remark: null, moveToAlternateNumbers: true, originalNumber: "+18153858585", reason: "Number reaches an unrelated business (\"Gypsy Glen Canine Castle\"); owner confirmed it's not their number." },
  { id: "cmxr9nwq602mtyqdlt73jzohe", remark: "Politely declined — said he's only doing early research, thanked rep for the call. Soft deferral, low near-term intent." },
  { id: "cmxr9nzjn02mxyqdlacaijo8e", remark: "Call cut off right after identity confirmed. No decline on record — call again to qualify." },
  { id: "cmxr9o44102n3yqdlsq4vdt4i", remark: null, moveToAlternateNumbers: true, originalNumber: "+1584478783", reason: "Phone number malformed, no connected call on record." },
  { id: "cmxr9oaue02nbyqdlwlwv8t4t", remark: "Only reached voicemail/gatekeeper, never spoke live. Email follow-up sent — call again to qualify." },
  { id: "cmxr9oc8v02ndyqdlozp9u5dy", remark: "No communications on record at all. Call to qualify." },
  { id: "cmxr9offw02nhyqdl9q0z9z6d", remark: "Calls went unanswered; follow-up email sent. No live conversation yet — call again." },
  { id: "cmxr9ogu902njyqdl5p79f3xv", remark: null, moveToAlternateNumbers: true, originalNumber: "+12222222", reason: "Phone number is a junk placeholder, no connected call on record." },
  { id: "cmxr9oil702nlyqdlqhvlxod4", remark: "Said it wasn't a good time, asked for a later callback. No decline — call back and qualify." },
  { id: "cmxr9oldt02npyqdlsqbl78hv", remark: "Says she never downloaded/requested anything — explicit disclaim, not interested. Low value." },
  { id: "cmxr9on5u02nryqdl11gaop74", remark: "Downloaded the white paper by mistake out of curiosity; not a lawyer, no real buying interest. Low intent, but cordial — low priority re-approach." },
  { id: "cmxr9p2h202obyqdlq1ooi8jj", remark: "Owner, first-time payroll system, wants budget-friendly options, ~2 month timeline, confirmed email. Call back and qualify." },
  { id: "cmxr9pgyv02otyqdlg2ufergl", remark: "Rambling, hard-to-follow call (AI/legal white paper), hung up without a clear decline. Low-quality lead — call again to re-qualify." },
  { id: "cmxr9po3602p1yqdlkqawmpyo", remark: "Connected calls exist but no usable transcript content; no decline on record. Call again to qualify." },
  { id: "cmxr9shd102s9yqdlks99554o", remark: "Call hung up right after rep's greeting (confirmed via internal note). No decline — call again." },
  { id: "cmxr9slu102sfyqdlx5r01sdp", remark: "Office manager, no software authority (company owned by investment group), but allowed info to be sent. Not a clear decline — call back and qualify." },
  { id: "cmxr9snoy02shyqdljwc5p40m", remark: "Reached an automated directory/extension menu only. No live contact yet — call again." },
  { id: "cmxr9sqk502slyqdl87mci7c4", remark: "Confirmed interest in payroll-only software, ~58 employees, Elko Motor Company. Ongoing positive engagement — call back and qualify." },
  { id: "cmxr9sw1s02styqdlzx8wz0lk", remark: "Asked for Lexi Jackson at PKG Contracting, placed on hold, call ended. No decline — call again." },
  { id: "cmxr9tey102tfyqdlwdehpay7", remark: "Confirmed email, handles payroll/HR manually, ~150 employees. Ongoing positive engagement — call back and qualify." },
];

async function main() {
  let remarkCount = 0;
  let movedCount = 0;

  for (const update of REMARK_UPDATES) {
    const row = await prisma.analysisResult.findUnique({
      where: { id: update.id },
      include: { lead: true },
    });
    if (!row) {
      console.log(`SKIP (not found): ${update.id}`);
      continue;
    }

    if (update.moveToAlternateNumbers) {
      await prisma.$transaction([
        prisma.alternateNumber.create({
          data: {
            leadId: row.leadId,
            originalNumber: update.originalNumber,
            alternateNumber: "PENDING_RESEARCH",
            source: "Apollo",
            verificationStatus: "Needs research",
            researchRemark: update.reason,
          },
        }),
        prisma.analysisResult.delete({ where: { id: row.id } }),
        prisma.lead.update({
          where: { id: row.leadId },
          data: { stage: "AlternativeNumbers" },
        }),
      ]);
      movedCount++;
      console.log(`MOVED to Alternative Numbers: ${row.lead.firstName} ${row.lead.lastName || ""} — ${update.reason}`);
    } else {
      await prisma.analysisResult.update({
        where: { id: row.id },
        data: { remark: update.remark },
      });
      remarkCount++;
    }
  }

  console.log(`\nDone. Remarks updated: ${remarkCount}. Moved to Alternative Numbers: ${movedCount}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
