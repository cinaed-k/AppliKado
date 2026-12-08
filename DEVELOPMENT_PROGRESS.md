# Development progress

Entries below are dated project-history records, not a substitute for current operating instructions. Current application release metadata is `20.0.0` in `package.json`; the optional motion layer reports its independent subsystem revision `20.3` in `src/motion.mjs`. For current architecture and setup, see `docs/ARCHITECTURE.md` and `docs/DEPLOYMENT.md`. Later Phase 2A and 2B entries supersede earlier notes that route pages or location photos were not locally generated/bundled.

## December 7, 2026 — AppliKado rebrand

Renamed the public and editorial experience, package metadata, local browser namespace, setup utility, Supabase schema identifiers and deployment documentation. Added a new A-and-checkmark wordmark symbol, matching SVG favicon and page metadata. Rebuilt the 56 static pages. Included the online source, SQL migration and seed for easy access; the setup utility enables the online build. Preserved the 41 fictional listings and existing layout and features. All 11 Node regression tests passed. The installer ran successfully twice in an isolated project and generated online modules passed Node syntax checks. Live Supabase credentials were not provided, so the online build and database integration were not exercised. Browser smoke testing was blocked by the environment; outdated screenshots were removed. The earlier checks below describe the prior project revision, not new browser verification.

## December 3, 2026 — static CMS revision

Migrated the available AppliKado project archive in place, including its source, tests, build and documentation. The accessible baseline contained six fixtures and no backend integration. Its six IDs are preserved. The revised architecture and visual direction are documented in AGENTS.md and docs/.

Delivered the homepage, search directory, five category pages, seeded and locally created detail views, saved list, About, FAQ, Contact, demo registration and login. The catalog has 8 scholarships, 8 internships, 9 hackathons or competitions, 8 events or webinars and 8 courses. Nine licensed photographs and two local font families are bundled.

The editor workspace includes publishing metrics, create/edit/delete, drafts, publish and unpublish, category and tag overview, photo selection and descriptions, submission review, demo role/status management and site settings. The public homepage, directory and detail views read local changes. Concurrent edits to an already changed listing prompt the editor to reload before saving.

## Verification

| Check | Result |
| --- | --- |
| ESLint | Passed for application, build scripts and Node tests |
| TypeScript | No-emit check of JavaScript modules passed |
| Node test runner | 11 tests passed |
| Production export | 56 HTML files; all local HTML links and asset references resolved |
| Rendered widths | Chromium at 390, 768 and 1440 CSS pixels; public pages and nine editor sections had no horizontal overflow |
| Browser interactions | Search, filters, sort, saved persistence, dialogs, validation, practice submissions, registration, login and CMS workflow passed |
| Cross-tab publication | An already-open detail page changed to unavailable on unpublish and returned on republish |
| Accessibility | axe-core reported zero violations for the selected WCAG A/AA tags on seven pages. Keyboard Escape dismissal was exercised |
| Browser screenshots | Desktop, tablet and mobile homepage, plus desktop Explore, Opportunity Details and CMS overview |

## Tools and limits

Inspected the live Handshake student page with Chrome and checked its desktop/mobile navigation markup. Used the Modern Web Guidance CLI dialog guide, Playwright with Chromium and axe-core. This run did not use a separate Chrome DevTools MCP server.

The project was verified in Chromium. Safari, Firefox, physical-device testing and a full manual assistive-technology audit remain unverified. No public deployment was performed. The supplied static export is ready for a static host. The Windows checkout from the earlier session was unavailable; this revision was made against the saved project archive.

## 0.3.0 — AppliKado 2.0 usability update

Implemented the partial directory shell/results refresh, category history navigation, account-required interactions, updated landing/auth/directory visual system, validated inputs and account-specific offline shortlists. Online source is already integrated; use existing Supabase configuration without re-running SQL. See UPGRADE.md and QA-UPGRADE.md for verification and remaining manual checks.

## 3.0
Single-document SPA, session-first navbar, cached public catalog, clean and legacy URL routing. Existing schema unchanged. See UPGRADE.md for limitations and local acceptance checks.

## 4.0 media upgrade
- Added public opportunity image bucket and additive media migration.
- Added cover/gallery uploads, previews, browser optimization, fallback photos, and photo-led categories.
- 30 automated tests passed; both SPA builds passed. Lint/typecheck unavailable because dev dependencies are incomplete in the build environment. Live Supabase and browser upload not tested.

## 5.0 student pages and navigation
Saved navigation appears on session restoration, independent of profile/bookmark reads. Removed Categories from the navbar and moved to Explore-only browsing; added mobile bookmark shortcut, public deadlines and resources routes, and QCU SBCS1A About content. Shared footer and FAQ updated. 34 tests pass; online/offline builds and local HTTP route checks pass. No live Supabase or visual interaction validation. See STUDENT-PAGES-UPGRADE.md.

### Final UI polish (16.0)
- Six locally bundled generated illustrations for empty states and profile completion.
- Global search uses the public catalog and page/organization shortcuts, with a native dialog and Ctrl/Command+K. No external search service or new database tables.
- Profile completion is calculated from six existing fields; no new required fields or avatar requirement.
- Feedback toast variants, mobile search access, and responsive layouts retained.
- Automated test coverage added in `test/polish.test.mjs`.

### CMS completion (17.0)
- Configurable homepage text, bundled hero photo, section headings, visibility and final call to action. Existing branding, routes and default content retained.
- Homepage preview and validated settings stored in existing `ak_site_values` rows (new allowed keys via migration 006).
- Editor-only JSON snapshot of opportunity and site-value records, and existing CSV export. Excludes account/submission tables and image binaries.
- Read-only Storage inventory compares all current and historical listing image references; unreferenced files older than seven days are flagged for administrator review, not automatically deleted.
- Editorial listing/draft search and selection scope clarification.
- Validation: 83 automated tests, offline build, 84 Chromium viewport/theme fixture checks; online build and live SQL/Supabase deployment unverified. See `docs/CMS-COMPLETION.md`.

## Phase 18 — Production readiness
Implemented atomic profile RPC (migration 007), bounded Supabase fetch/route reads, connectivity feedback, in-memory dirty-form protection, same-form submission retry IDs and GitHub quality workflow. Added source-level regression tests and a read-only schema audit. Live database permissions, SMTP, Vercel online build and real-device acceptance remain to be verified; see `docs/PRODUCTION-READINESS.md`.

## Phase 19 — Content finalization (2026-12-08)
- Eight official-source dated opportunities and eleven program resources.
- Actual attributed QCU/Benilde/San Juan location photos via licensed remote thumbnails, local fallbacks.
- Non-destructive catalog migration 008, direct organizer links, practice application distinction.
- Live acceptance and external image delivery pending. See `docs/CONTENT-FINALIZATION.md`.

## 19.1 — Copyright & content compliance
- Added public copyright/media credits and independent-project disclaimer, copyright concern contact flow, editorial rights declarations and additive image attribution migration.
- Default hero uses the actual QCU location photo when available; local-first photo delivery and bounded build-time download, with clearly described stock fallbacks. Image binaries could not be fetched in the working environment; manual installation is documented.
- 104 automated tests passed; offline build passed. Live SQL, online build, photograph transfer and trademark clearance remain pending.

## 20.0 — Final release
- About: purpose, mission, vision, student workflow and independent CMS responsibility.
- CMS overview: responsive KPI cards, publication/category/submission charts and real 14-day member listing-day counts.
- Optional Web Push: per-device opt-in, revocation, generic service-worker alerts, protected scheduled Supabase worker. Deployment and consent are required; not verified live.
- Final release handover and demonstration/acceptance checklist: `docs/FINAL-RELEASE.md`.

## Phase 2A: Public route rendering
- Offline and online builds now emit seeded HTML for the five category routes and published listing-ID.html detail routes, plus a static 404.html.
- Shared route rendering retains the SPA entrypoints, route metadata, escaping and client-side navigation. Query-based opportunity URLs remain SPA-compatible.
- Added build-level tests that run both production builds and inspect their generated category, detail and not-found pages before JavaScript.

## Phase 2B: Local location media
- Added the three verified CC BY-SA 4.0 Wikimedia Commons originals to `src/media/` with per-file attribution and license records in `docs/MEDIA.md`.
- Location photos now load from local files with the bundled illustrative campus photo as a local fallback. Both builders require and copy all three files; the online build no longer downloads images.
- Updated media rights guidance and generated-build tests for local assets, category/detail image references, accessible fallback behavior and offline availability.

## Phase 2C: Documentation consistency
- Reconciled the current architecture, security boundaries, build commands and hosting instructions with the offline/demo and online implementations.
- Marked earlier patch and acceptance documents as historical where their migration, SPA output, or external-image instructions have been superseded. No application code, dependency metadata, database schema, or policies were changed for this documentation pass.

## Phase 3D-4: Visual accessibility contrast (2026-12-09)
- Added explicit contrast-safe placeholder, control-boundary, dark navigation, focus-indicator and editorial chart colors while preserving the previously verified muted-text tokens.
- Added WCAG contrast regression tests for light and dark surfaces.
