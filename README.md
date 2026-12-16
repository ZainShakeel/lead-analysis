# Lead Analysis Dashboard

Software Finder — DG Lead Analysis automated dashboard system. Replaces the
earlier Google Sheets-based process with a proper web app: upload a daily
HubSpot export, the system diffs it against the previous upload, sorts new
leads into category tabs, and (once the analysis engine is wired up) flags
re-approach candidates, alternate numbers, and vendor re-engagement
opportunities.

## Stack

Next.js (App Router, TypeScript, Tailwind CSS) + Prisma + PostgreSQL,
deployed on Vercel with Vercel Postgres.

## Local setup

1. `npm install`
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to a real Postgres
   connection string (see "Database" below).
3. `npx prisma migrate dev --name init` — creates the tables.
4. `npm run dev` — open http://localhost:3000.

## Database (Vercel Postgres)

This project has no database yet — that's the next setup step:

1. In your Vercel account, create a new Postgres database (Storage → Create
   Database → Postgres).
2. Import this GitHub repo as a new Vercel project (connects auto-deploy on
   every push to `main`).
3. Connect the Postgres database to that Vercel project — Vercel will set
   `DATABASE_URL` (and related env vars) automatically.
4. Pull that env var locally for local development: `vercel env pull .env`
   (or copy it manually into `.env`).
5. Run migrations against it: `npx prisma migrate deploy`.

## What's built vs. stubbed

**Built and working:**
- Daily upload page (`/upload`) — parses CSV/XLSX, diffs against all
  previously-seen HubSpot Record IDs, inserts only genuinely new leads,
  sorts them into the 6 base category tabs.
- 6 base category tab pages: NI, NQL, Unresponsive, Sent to QA, QA On Hold,
  Unapproved — filterable by source/owner/date, each row links to HubSpot.
- 3 derived tab pages: Target Leads, Alternative Numbers, Re-Engagement
  Opportunities — these read from the database but will stay empty until
  the analysis engine (below) is implemented.
- Main dashboard (`/`) with live stat cards and charts.

**Stubbed — real logic not implemented yet:**
- `lib/analysis/analyzeLead.ts` — will fetch HubSpot call transcripts and
  judge whether an SDR's NI/NQL marking holds up, to populate Target Leads.
- `lib/analysis/findAlternateNumber.ts` — will call Apollo/GetLeads to find
  alternate numbers, to populate Alternative Numbers.
- `lib/analysis/checkVendorEligibility.ts` — will parse the "All in One
  Vendor Checklist" Excel file to find re-approachable vendors, to populate
  Re-Engagement Opportunities.

None of these stubs call HubSpot, Apollo, or GetLeads yet, and **nothing in
this app writes back to HubSpot** (no notes, no field/status updates) — that
is a deliberately separate future phase pending HubSpot write-access setup.

## Branding

`lib/theme.ts` holds placeholder brand colors and a logo slot — swap in
Software Finder's real colors/logo there once available; the rest of the UI
reads from this file.
