const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const updates = [
  {
    id: 'cmxynnuts000zbivyr6qs7zfj',
    employeeCount: '800',
    painPoints: 'Exigent Mechanical (9 operating companies, 23 unions) VP of HR is open to reviewing cost-effective UKG alternatives purely on cost grounds, but explicitly said she is not currently inclined to switch — a long (~6 month) implementation timeline would be needed if she changes her mind.',
    originalVendorReason: 'Push QA: cost-effective UKG alternative',
    remark: 'Re-approach: Exigent Mechanical VP of HR reviewed Paycor/Rippling/Netchex/TCP as UKG alternatives for cost reasons but stated no current intent to switch; worth a check-in given the ~6 month timeline she quoted.',
  },
  {
    id: 'cmxynnxp30011bivyj3s80m9f',
    employeeCount: '15',
    painPoints: 'US staffing firm decision-maker confirmed he would forward Paychex/ADP payroll and HR materials to his HR team and senior management, but no live decision has been confirmed yet.',
    originalVendorReason: 'Push QA: forward payroll materials internally',
    remark: 'Re-approach: Devender Palani (Ccsitusa) confirmed he would circulate Paychex/ADP materials internally within ~3 months — worth checking if that internal review concluded.',
  },
  {
    id: 'cmxyno0ky0013bivyfzn9mk8k',
    employeeCount: '3',
    painPoints: 'Private counseling practice (John Joyce, MSW) manually processes payroll for 3 caregivers in Arizona and discussed specific needs (tax deductions, workers comp, compliance) with the rep; ADP/Paychex comparisons were promised but a timeline of 1-3 months was given.',
    originalVendorReason: 'Push QA: affordable payroll for small caregiver team',
    remark: 'Re-approach: John Joyce requested ADP/Paychex comparisons for a 3-person caregiver payroll currently done manually — genuine, detailed need confirmed on the call, decision expected within 1-3 months.',
  },
  {
    id: 'cmxynpmpo0015bivykdxw7eue',
    employeeCount: '40',
    painPoints: 'Sher Tremonte (Legal Services, 40 employees) partner is open to reviewing legal practice management alternatives for usability/cost/AI automation reasons versus the current tool.',
    originalVendorReason: 'Push QA: usability/cost/AI alternative to current legal PM tool',
    remark: 'Re-approach: Brian Kidd (Partner, Sher Tremonte) agreed to receive PracticePanther/Filevine info by email and asked for a follow-up after New Year — ~6-9 month timeline, worth a post-holiday check-in.',
  },
  {
    id: 'cmxynpwqj0017bivy61k0j9de',
    employeeCount: '4',
    painPoints: 'Tri County Glass (Construction, 4 employees) wants a payroll + expense-tracking system to move off spreadsheets; no current system in place.',
    originalVendorReason: 'Push QA: replace spreadsheet payroll/expense tracking',
    remark: 'Re-approach: John Hunsaker (Office Manager, Tri County Glass) wants ADP/Paychex-type payroll + expense tracking within a month to replace spreadsheets — small but concrete, time-boxed need.',
  },
  {
    id: 'cmxynpzsz0019bivyzcwp1n5m',
    employeeCount: null,
    painPoints: 'New cash-pay alternative medicine/health coaching practice (not yet open, targeting Dec/Jan launch) requested Healthy EHR pricing and discussed patient records, intake forms, scheduling, and patient portal needs in detail.',
    originalVendorReason: 'Push QA: EHR for pre-launch practice',
    remark: 'Re-approach: Curtis Brown (Bethesda Living Waters) requested detailed Healthy EHR pricing/features ahead of a Dec/Jan practice launch — confirmed email on file, genuine pre-launch interest.',
  },
  {
    id: 'cmxynq2gl001bbivytn7g9rke',
    employeeCount: '50',
    painPoints: 'Lilly Technology (~50 employees) manager is satisfied with current ADP but agreed to review more cost-effective HR/payroll alternatives for pricing reasons.',
    originalVendorReason: 'Push QA: cost-effective alternative to current ADP setup',
    remark: 'Re-approach: Harry Kollati (Lilli Technology) is satisfied with ADP but agreed to review Paychex/APS Payroll/BambooHR/Paylocity on cost within ~1 month and considered a demo — worth following up given stated openness.',
  },
  {
    id: 'cmxynq5b5001dbivyr4kwp4la',
    employeeCount: '2',
    painPoints: 'Diesel Accounting & Tax Services (2-person firm) currently manages client accounting manually and requested TPS accounting practice management pricing as a QuickBooks alternative.',
    originalVendorReason: 'Push QA: QuickBooks alternative for small accounting firm',
    remark: 'Re-approach: Alice (Diesel Accounting & Tax Services) requested TPS pricing as a manual-process replacement — small 2-person firm, decision timeline within 3 months.',
  },
  {
    id: 'cmxynq86g001fbivyt3bbph42',
    employeeCount: '400',
    painPoints: "O'Fallon Township High School (~400 employees) payroll manager paused her vendor decision ~6 months ago pending Frontline improvements, but explicitly agreed to receive info on APS Payroll, Paycom, Assure Operations, a PEO option, and TCP time-tracking.",
    originalVendorReason: 'Push QA: payroll alternative pending Frontline issues',
    remark: "Re-approach: Suzanne Roberts (O'Fallon Township High School) paused her decision pending Frontline fixes but confirmed email and explicit interest in APS Payroll/Paycom/Assure/TCP comparisons — worth checking if Frontline issues persist.",
  },
  {
    id: 'cmxynqb13001hbivyeuyfwjtg',
    employeeCount: null,
    painPoints: 'Inbound interest in Charm EHR with pricing requested directly, but no live call has connected yet — only voicemails exchanged so far.',
    originalVendorReason: 'Push QA: confirm inbound EHR interest',
    remark: 'Re-approach: Lora Allen requested Charm EHR pricing directly (inbound) but only voicemails have connected so far — genuine interest confirmed, needs a live conversation to move forward.',
  },
];

(async () => {
  for (const u of updates) {
    const { id, ...data } = u;
    const result = await prisma.vendorReengagement.update({ where: { id }, data });
    console.log('Updated', id, '-> employeeCount:', result.employeeCount);
  }
  await prisma.$disconnect();
})();
