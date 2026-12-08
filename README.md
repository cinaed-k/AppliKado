# AppliKado 20.0

An independent student-centered opportunity directory and content management system by Quezon City University, BS Computer Science, SBCS1A. Discover scholarships, internships, competitions, webinars and courses; save opportunities, explore preference-based AppliMatch recommendations, track deadlines and prepare applications. Source-linked opportunities lead to official organizers. Practice submissions are classroom exercises, not real applications. Unsourced entries may be fictional.

## Editions
- **Online**: Vercel-hosted SPA with Supabase Auth, database and Storage. Authorized editors manage listings, drafts, revisions, rights information, homepage and editorial analytics. Optional Web Push uses a scheduled Supabase Edge Function.
- **Offline demo**: browser-local data and demonstration accounts; no live account verification, shared database or external notifications. The directory contains a curated snapshot and may have outdated deadlines.

## Existing deployment (19.1 → 20.0)
See [Final release and handover](docs/FINAL-RELEASE.md). Back up the existing database, apply `supabase/migrations/202612080010_final_release.sql`, then upload the updated files to their corresponding GitHub paths. Do not reseed or reset the existing database. Web Push requires a separate optional setup, described in the handover. For a new installation, apply the numbered migrations in order and use the deployment guide in `docs/` as historical setup context; the final-release guide supersedes older feature descriptions.

## Local development (Node.js 22+)
```sh
npm ci
npm test
npm run build
npm start
```
For the online edition, configure `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` privately using `.env.example` as a reference, then run `npm run build:online`. Only the publishable key belongs in the browser. Never commit private credentials. The optional location-photo downloader has local fallbacks; see the Phase 19.1 media guide and Credits page.

## Project structure
- `src/`: native browser modules, responsive styles, licensed media and illustrations.
- `online/`: Supabase integration, SPA startup and online build.
- `supabase/migrations/`: additive database schema and safeguards.
- `supabase/functions/send-reminders/`: optional private scheduled push worker.
- `scripts/`, `test/`, `.github/workflows/`: build and regression checks.
- `docs/FINAL-RELEASE.md`: installation, privacy, notification configuration, live acceptance checklist and classroom demonstration sequence.

Live testing remains the project team's responsibility. Verify official source links, image licenses, database permissions, real registration/email behavior, supported devices and deployment before presenting. The final release is a code milestone, not certification of a production service.
