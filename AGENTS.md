# AppliKado project instructions

AppliKado is an academic student opportunity guide with two editions: an offline/demo edition and an online Supabase edition. The application release is **20.0.0** in `package.json`. Read [the README](README.md), [architecture guide](docs/ARCHITECTURE.md), and [deployment guide](docs/DEPLOYMENT.md) for current behavior and operation. Historical patch files describe earlier project states and must not be treated as current installation instructions.

## Product and data boundaries

- Keep the public experience student-facing and the editorial tools inside the CMS.
- Clearly identify practice submissions, demo accounts, simulated roles, and classroom workflows where users encounter them. The offline demo's roles are browser-local conveniences, not access controls.
- The catalog is seeded from `src/opportunities.json`; category definitions, validation and media helpers live in `src/catalog.mjs`. Keep the five public category routes aligned with those category definitions and preserve established listing IDs and direct links.
- Catalog entries may be source-linked real opportunities or clearly fictional/demo examples. Do not imply affiliation, eligibility, endorsement, availability, or that practice submissions reach organizers. Keep external sources and review dates accurate.
- Use local bundled media where configured. Keep creator, source, license and required attribution together in `docs/MEDIA.md`; do not claim rights without evidence.
- Escape fixture, catalog, database, and browser-local text before HTML interpolation. Preserve seeded public page readability before JavaScript runs.
- Do not place secrets, private student data, or credentials in browser code, generated files, public documentation, or committed configuration.

## Editions and trust boundaries

- **Offline/demo:** `scripts/build.mjs` creates a static demo from the local JSON catalog. `src/store.mjs` stores demo personas, edits and interactions in origin-scoped browser storage. It has no live authentication, shared database, or server-enforced roles; do not treat its demo accounts or content as protected.
- **Online:** `online/build.mjs` creates the static online application and seeded public category/detail HTML. `online/` integrates Supabase Auth, Postgres and Storage. Database policies and server-side functions are the authorization boundary; frontend visibility checks are not security controls. Treat `supabase/migrations/` as the schema/policy source of truth and `supabase/functions/` as server-side code. Do not expose service-role, private VAPID, or cron credentials in browser code.
- Shared catalog, route and rendering behavior belongs in `src/catalog.mjs`, `src/router.mjs`, `src/public.mjs` and `src/render.mjs` where practical. Keep edition-specific data access in `src/` demo modules or `online/` integration modules; avoid duplicating shared page rendering.

## Source of truth

- Package scripts and supported Node version: `package.json` and `package-lock.json`.
- Seeded public content and category data: `src/opportunities.json` and `src/catalog.mjs`.
- Shared HTML, route and page rendering: `src/render.mjs`, `src/public.mjs`, and `src/router.mjs`.
- Offline browser state and build: `src/store.mjs`, `scripts/build.mjs`, and `scripts/server.mjs`.
- Online startup, data access and build: `online/client.mjs`, `online/backend.mjs`, and `online/build.mjs`.
- Online schema, access policies, seed and optional worker: `supabase/migrations/`, `supabase/seed.sql`, and `supabase/functions/`.
- Hosting and CI configuration: `netlify.toml`, `vercel.json`, and `.github/workflows/quality.yml`.
- Media rights record: `docs/MEDIA.md`; current development/deployment guidance: `README.md`, `docs/ARCHITECTURE.md`, and `docs/DEPLOYMENT.md`.

## Implementation and validation

- Use Node.js 22 or newer. Install the committed dependency versions with `npm ci`; do not replace or regenerate the lockfile as part of unrelated work.
- Available checks are `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`, `npm run build:online`, `node scripts/verify-online.mjs`, and `git diff --check`. The GitHub Actions quality workflow runs the automated checks and both builds.
- Source changes should be covered by focused tests. Route, rendering, build, CMS, filter, form, or storage changes should also be checked in a browser when the required browser tooling is available. The optional Playwright browser walkthrough and prerequisites are documented in `docs/QA.md`; Playwright is not an npm dependency.
- Run the relevant edition's build after changing its source. `npm run dev` builds and serves the offline demo; `npm start` serves the existing `dist/` output.
- Keep changes scoped to the requested task. Do not change authentication, authorization, database policies, migrations, UI, or deployment state without an explicit task scope. Never commit, push, or deploy unless requested.
- Update `DEVELOPMENT_PROGRESS.md` when a change alters implementation scope or project workflow. Documentation-only corrections do not require rewriting historical progress entries; add a dated note when the documentation milestone itself should be recorded.
