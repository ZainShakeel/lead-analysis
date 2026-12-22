# Lead Analysis Dashboard

Internal web dashboard for Software Finder's Demand Generation team. Replaces the
manual Google Sheets lead-analysis workflow with a single system: upload a daily
HubSpot export, the dashboard categorizes every lead, researches missing contact
numbers, flags leads worth re-approaching, and queues notes for HubSpot — all
backed by a real database instead of spreadsheet tabs.

- **Live URL:** https://lead-analysis-two.vercel.app
- **Repository:** https://github.com/ZainShakeel/lead-analysis
- **Hosting:** Vercel (auto-deploys on every push to `main`)
- **Database:** Prisma Postgres (`db.prisma.io`)
- **Login:** email + password, 3 accounts provisioned (Zain, Umer, Khawaja Muhammad Yussaf)

---

## 1. What this system does, end to end

1. **Upload.** Every day, a HubSpot CRM export (`.xlsx`/`.csv`) is uploaded on the
   Upload page. The system diffs it against every lead ever seen (by HubSpot
   Record ID) and inserts only genuinely new leads — re-uploading the same file,
   or an export that includes old rows, never creates duplicates.
2. **Categorize.** Each new lead's HubSpot "Lead Status" maps to one of six base
   categories: **NI, NQL, Unresponsive, Sent to QA, QA On Hold, Unapproved**.
   A lead with an unrecognized status is skipped (not silently miscategorized).
3. **Auto-research (Alternative Numbers).** Leads with a contact-info problem
   (Unresponsive, or NI/NQL with a Wrong Number / Unreachable / Missing
   Information / Unresponsive sub-status) are automatically looked up via
   **Apollo**, falling back to **GetLeads**, for a working alternate phone number.
   - Number found → lead moves to **Alternative Numbers** tab.
   - No number found, or the only number is DNC-listed → lead moves to
     **Lead Nurturing** (not callable, parked for slower-cadence follow-up).
4. **Day-0 pre-analysis (vendor re-approach fit).** The moment a lead lands in
   Unapproved / Sent to QA / QA On Hold, the system reads its HubSpot notes and
   call summaries and compares them against the **All in One Vendor Checklist**
   (committed at `data/vendor-checklist.xlsx`) to judge whether it's worth
   re-approaching for a *different* vendor/category than originally pursued.
   This produces a verdict — **ReApproach** or **NoSignal** — stored on the lead
   immediately, independent of the Day+2 wait below.
5. **Day+2 wait, then Check Status.** The 2-day wait exists only to give the CF
   (Conversion/Follow-up) team a chance to convert the lead themselves first.
   Once 2 days have passed since the status changed, the **D+2 Checker** tab's
   "Check Status" button becomes active. Clicking it does a live HubSpot check:
   - Already converted (Opportunity/Recon) → lead moves to **ConvertedByCF**,
     the Day-0 pre-analysis is simply discarded — CF got there first.
   - Not converted, and the Day-0 verdict was **ReApproach** → lead moves
     straight to **Re-Engagement Opportunities**, carrying the pre-analysis
     note and suggested vendor.
   - Not converted, verdict **NoSignal** → lead just stays in its original
     category tab, nothing further happens.
6. **NI/NQL → Target Leads.** For NI/NQL leads, the "Analyze" button on the
   Upload page triggers a transcript-based audit: did the SDR's Not
   Interested/Not Qualified call actually hold up? If the evidence doesn't
   support the disqualification, the lead is flagged **Invalid** and appears in
   the **Target Leads** tab with the specific evidence and a short re-approach
   note.
7. **Push to HubSpot.** Every flagged tab (Target Leads, Alternative Numbers,
   Re-Engagement) has a **Push** button per row (and a bulk "select all" option).
   Clicking Push does **not** write to HubSpot directly — it queues the note
   (`pushRequestedAt` is set, the row immediately shows a green "Pushed" badge
   and moves into the "Pushed" filter). The actual HubSpot write — adding the
   note and @-mentioning the right people — is done afterward via the Claude
   Code + Chrome extension workflow, never automatically. This is a deliberate,
   standing rule: **this system never writes to HubSpot on its own.**
8. **Conversions tracking.** Every known HubSpot conversion (lead reaching
   Opportunity+) is recorded in the Conversions tab, whether or not this
   system ever flagged that lead — so you can see both "our flagged leads that
   converted" and "conversions that happened on their own" (e.g. inbound
   Channel Partner leads).

---

## 2. Tabs / pages in the dashboard

| Tab | What it shows |
|---|---|
| **Dashboard** (`/`) | Top-level stats: leads by category, by source, recent upload activity. |
| **Conversions** | Every tracked HubSpot conversion, flagged or not, with vendor + DG note, filterable by vendor/date. |
| **NI / NQL / Unresponsive / Sent to QA / QA On Hold / Unapproved** | The 6 base category tabs — every lead currently sitting in that status, unfiltered raw view. |
| **Target Leads** | NI/NQL leads whose disqualification didn't hold up against transcript evidence — ready for re-approach. |
| **Alternative Numbers** | Leads with a found, callable alternate number (Apollo/GetLeads) — ready to have HubSpot's phone field updated. |
| **Re-Engagement Opportunities** | Unapproved/Sent to QA/QA On Hold leads confirmed (via D+2 Checker) not already converted by CF, and flagged re-approachable for a different vendor. |
| **Lead Nurturing** | Leads with no usable contact number (not found, or DNC) — parked, not actively worked. |
| **D+2 Checker** | Operational view of every Unapproved/Sent to QA/QA On Hold lead's Day-0 verdict and Day+2 wait countdown, with the "Check Status" resolution button. |
| **Last Activity Check** | Batch tool to check whether a pushed lead has seen any new HubSpot activity since the note was added. |
| **Daily Run Log** | Per-upload summary: how many leads came in, how they broke down by category, what got auto-researched/pre-analyzed. |
| **Upload** | Where the daily HubSpot export file is uploaded; also where NI/NQL "Analyze" is triggered per upload. |

Every list tab supports **pagination** (20 rows/page), a **Pushed / Not Pushed
filter**, and (on the three flagged tabs) a **team (lead source)** and
**vendor category** filter.

---

## 3. Database schema (Prisma / Postgres)

### Core tables

- **`Lead`** — one row per unique HubSpot contact (keyed by `hubspotRecordId`,
  never by name/email — this is how duplicate uploads are prevented). Holds
  the raw HubSpot fields (name, email, phone, source, vendor category, SDR
  notes), its current `category` (one of the 6 base categories) and `stage`
  (which tab it's logically in — see below), plus the Day-0 pre-analysis
  fields (`preAnalysisVerdict`, `preAnalysisNote`, `preAnalysisSuggestedVendor`)
  and the D+2 Checker's tracking fields (`d2CheckRequestedAt`,
  `d2CheckCompletedAt`).

- **`Lead.stage`** (enum `LeadStage`) is the single source of truth for which
  tab a lead currently belongs to — a lead is in exactly one stage at a time,
  so it never shows in two tabs simultaneously:
  `Base → TargetLeads | AlternativeNumbers | ReEngagement | LeadNurturing | ConvertedByCF | Resolved`

- **`UploadSnapshot`** — one row per daily upload. Tracks row counts and the
  category breakdown of genuinely new leads from that file.

- **`AnalysisJob`** — one row per (upload, category) pair, tracking the
  NI/NQL "Analyze" button's queue/running/done state and result counts.

- **`AnalysisResult`** — the Target Leads data: verdict, evidence, re-approach
  remark, plus the push-queue fields (`notePushed`, `pushRequestedAt`,
  `pushedAt`) and the activity-check fields.

- **`AlternateNumber`** — the Alternative Numbers data: original/alternate
  phone, source (Apollo/GetLeads), verification status, research remark, same
  push-queue + activity-check fields.

- **`VendorReengagement`** — the Re-Engagement Opportunities data: why the
  lead was originally disqualified, suggested vendor, employee count, pain
  points, remark, same push-queue + activity-check fields.

- **`QAOnHoldAnalysis`** — same shape as `VendorReengagement`, kept as a
  separate table so the QA On Hold tab's own structured-analysis columns
  never mix with Re-Engagement's rows.

- **`Conversion`** — every known HubSpot conversion, tagged with
  `sourceType` (`TargetLead` / `AlternateNumber` / `VendorReengagement` /
  `QAOnHoldAnalysis` / `Direct` — i.e. flagged by this system or not).

- **`User`** / **`Session`** — login accounts and DB-backed sessions (no JWT
  secret to manage; the session cookie just references a row here).

Every push-queue table follows the same pattern: **`Push` in the UI only sets
`pushRequestedAt`** (shows the "Pushed" badge immediately) — **`notePushed`
and `pushedAt` only get set once a human actually writes the note to HubSpot**
via the Chrome extension. The "Pushed" filter matches either field, so a
just-clicked row shows up there right away without waiting for the HubSpot
write-back.

---

## 4. Automation status — what's live vs. what needs a human today

This system was built so that **adding one set of API keys makes the entire
analysis pipeline fully automatic** — no code changes needed. As of today:

| Capability | Status | Needs |
|---|---|---|
| Upload, categorization, deduplication | ✅ Fully automatic | — |
| Alternative-number research (Apollo → GetLeads) | ⏳ Code ready, inactive | `APOLLO_API_KEY`, `GETLEADS_API_KEY` |
| Day-0 pre-analysis (Unapproved/Sent to QA/QA On Hold vendor-fit) | ⏳ Code ready, inactive | `HUBSPOT_PRIVATE_APP_TOKEN`, `ANTHROPIC_API_KEY` |
| D+2 Checker "Check Status" live resolution | ⏳ Code ready, inactive | `HUBSPOT_PRIVATE_APP_TOKEN` |
| NI/NQL "Analyze" (Target Leads) | ⏳ Code ready, inactive | `HUBSPOT_PRIVATE_APP_TOKEN`, `ANTHROPIC_API_KEY` |
| Writing notes/numbers back to HubSpot | 🚫 Always manual, by design | Chrome extension, operator-driven |

When a required key is **not** set, each feature falls back gracefully to the
current manual process (a human — via the Claude Code session — reads
HubSpot and fills in the result) rather than failing or skipping silently.
Nothing breaks either way; it just runs with or without a human in the loop.

### The 4 keys and what each unlocks

1. **`HUBSPOT_PRIVATE_APP_TOKEN`** — a HubSpot Private App token with
   **read-only** scopes (`crm.objects.contacts.read`,
   `crm.schemas.contacts.read`, `crm.objects.notes.read`,
   `crm.objects.calls.read`). Requires a HubSpot Super Admin to create the
   Private App. This lets the dashboard read contact status, notes, and call
   summaries live — it never writes to HubSpot (that stays manual/Chrome by
   design, regardless of this key).
2. **`ANTHROPIC_API_KEY`** — a Claude API key from console.anthropic.com
   (separate billing from any Claude.ai subscription — pay-as-you-go). This is
   what lets the dashboard make the same kind of transcript/notes judgment a
   human analyst does (is this disqualification justified? does this lead fit
   a different vendor?) — not a keyword match, a real per-lead read of the
   evidence. Estimated cost: roughly $0.01–$0.015 per lead analyzed; at
   ~8,000 leads/month, roughly $80–100/month.
3. **`APOLLO_API_KEY`** — existing Apollo.io account's API key, for the
   primary alternate-number lookup.
4. **`GETLEADS_API_KEY`** — existing GetLeads.io account's API key, used as
   the fallback when Apollo has no match.

---

## 5. Standing rules (do not change without explicit sign-off)

- **Never write to HubSpot automatically.** Push always queues; the actual
  HubSpot note/number update is a manual Chrome-extension step.
- **Never fabricate a phone number, vendor fit, or re-approach signal** not
  actually supported by evidence. An empty note or generic disqualification
  is "no signal," not a manufactured opportunity.
- **Mention spellings are fixed:** "Umer Faraz" and "Khawaja Muhammad Yussaf"
  — never alter these.
- **Dedup key is always `hubspotRecordId`**, never name or email.

---

## 6. Local development

```bash
npm install
npx prisma generate
npx prisma migrate deploy   # or `migrate dev` when adding new migrations
npm run dev
```

Requires a `.env` with `DATABASE_URL` and `DATABASE_URL_POOLED` pointing at
the Prisma Postgres instance (see Vercel's Storage tab for connection
strings). The four automation keys above are optional for local dev — every
feature degrades gracefully without them.
