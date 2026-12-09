# AppliKado

An independent student-centered opportunity directory and content management system by Quezon City University, BS Computer Science, SBCS1A. Discover scholarships, internships, competitions, webinars and courses; save opportunities, explore preference-based AppliMatch recommendations, track deadlines and prepare applications. Source-linked opportunities lead to official organizers. Practice submissions are classroom exercises, not real applications. Unsourced entries may be fictional.

[Live website](https://applikado.vercel.app/)

## Editions
- **Online**: static SPA deployed through Vercel, with Supabase Auth, database and Storage. Authorized editors manage listings, drafts, revisions, rights information, homepage and editorial analytics. Optional Web Push uses a scheduled Supabase Edge Function. Students can export their own account data and permanently delete their accounts with password confirmation.
- **Offline demo**: browser-local data and demonstration accounts; no live account verification, shared database or external notifications. The directory contains a curated snapshot and may have outdated deadlines.

Static builds include pre-rendered HTML for all five category routes and seeded listing-ID.html opportunity routes, plus a 404.html fallback. Clean category paths and their .html aliases share the same content. Query-based /opportunity?id=... links remain supported by the SPA; static hosts cannot select different HTML files by query value, so generated seeded detail links use the listing-ID paths.

## Current setup and release notes
Use [Consolidated upgrade notes](docs/UPGRADE-NOTES.md) as the current upgrade index, [Development and deployment](docs/DEPLOYMENT.md) for local and Vercel instructions, and [Architecture](docs/ARCHITECTURE.md) for the two editions and their trust boundaries. [Final release and handover](docs/FINAL-RELEASE.md) records the 20.0 release and its migration; check the target Supabase project's applied migration state before applying any SQL. Never reset or reseed an existing project as a routine upgrade step.

See [Account management](docs/ACCOUNT-PRIVACY.md) for the account privacy migrations and deletion function. The project owner reports migration 011 and the deletion function are deployed. Before deploying the private-avatar frontend, check the target project's migration ledger and apply migration 012 once if it is missing.

## Local development (Node.js 22+)
```sh
npm ci
npm test
npm run dev
```

`npm run dev` builds and serves the offline/demo edition on loopback. To create its static output without starting the server, run `npm run build`. For an online build, configure `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` using `.env.example`, then run `npm run build:online`. The publishable key is intentionally included in the browser build; service-role and other privileged secrets must remain server-side. `npm start` serves the existing `dist/` output and does not build an edition. The three location photos are bundled locally; builds and runtime rendering do not download them. See [Media credits](docs/MEDIA.md).

## Project structure
- `src/`: native browser modules, responsive styles, licensed media and illustrations.
- `online/`: Supabase integration, SPA startup and online build.
- `supabase/migrations/`: additive database schema and safeguards.
- `supabase/functions/`: optional scheduled push worker and authenticated account-deletion endpoint.
- `scripts/`, `test/`, `.github/workflows/`: build and regression checks.
- `docs/ARCHITECTURE.md` and `docs/DEPLOYMENT.md`: current architecture and operating instructions.
- `docs/FINAL-RELEASE.md`: dated 20.0 release handover, migration record, privacy, optional notification setup and acceptance checklist.
- `docs/UPGRADE-NOTES.md`: current upgrade index consolidating deployment, migrations, architecture, privacy and acceptance guidance.
- `docs/MEDIA.md`: media sources, licenses and required attribution.

Recent improvements include pre-rendered category and opportunity pages, locally bundled attributed campus photos, responsive layouts, reduced entrance-animation obstruction, keyboard navigation and contrast improvements.

Live testing remains the project team's responsibility. Verify official source links, image licenses, database permissions, real registration/email behavior, supported devices and deployment before presenting. The final release is a code milestone, not certification of a production service.
