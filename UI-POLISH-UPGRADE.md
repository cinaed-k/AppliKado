# AppliKado 15.1 — Visual polish and UI fixes

> **Historical patch notes:** This file describes an earlier UI patch and is not a current deployment instruction. Current project operation is documented in [README](README.md) and [Deployment](docs/DEPLOYMENT.md).

Apply to AppliKado 15.0 (with earlier updates already installed). Extract the files into the existing project folder, preserving the directory paths. No new database migration, new dependency, or environment variable is required. Existing Supabase data is untouched. Do not rerun migrations. Keep `.env` and `.git`.

## Changes
- Cover photos now have a consistent full-width 16:9 frame on split-view and standalone listing detail pages; directory thumbnails have consistent dimensions. Images use object-fit: cover (cropping edges if needed), and the original can be enlarged using the lightbox.
- Native stretched title links make the whole opportunity card clickable, including its image and empty space. Bookmark buttons remain independent. On desktop the existing SPA split-view handler selects the listing; on mobile the same link opens its detail route.
- Homepage signup CTA is absent during session restoration and switches to My dashboard when a session is available. Protected account screens do not offer another account to a signed-in but inactive/unavailable profile.
- Calendar: month controls, Today shortcut, category-colored deadlines, current-day marker, chronological agenda, saved filter, and responsive compact mobile grid. More than three events on a day link to the complete agenda. The existing list view remains available.
- CMS native checkbox sizes, left-aligned row selection, Select all and selected count. Existing bulk confirmation and database access checks remain.
- Appearance control moved from footer to navbar, with moon in light mode and sun in dark mode; accessible button name changes with the current mode. Stored appearance is applied before stylesheet painting.
- Dark-mode fixes cover About, facts, account and media controls, deadline cards, form feedback and navigation. No claim of exhaustive WCAG compliance.

## Local verification
Run `npm test`, `npm run build:online`, `npm start`. Existing .env is required for the real online build.
64/64 automated tests passed. Offline and online SPA builds passed (online build used dummy public credentials for verification). Chromium rendered static fixtures using actual project markup, CSS and bundled images at 1440px and 390px widths. Six layouts had no horizontal document overflow at these tested sizes. Verified a full-width cover frame, hit-testing on a listing card image and its independent bookmark, 18x18 checkbox sizing and About section computed foreground/background. Fixtures used sample dates, listings and account state, not a live Supabase session. Full live browser flows and actual database actions still require your testing.

## Manual acceptance
1. Explore: click image, description, and empty space of different listing cards; each selects details on desktop. On mobile, it opens the listing route. Bookmark must not navigate.
2. Compare covers of several listings in split and standalone view; lightbox should open normally.
3. Sign in and return to Home. Refresh. No Create an account CTA should flash; signed-in CTA opens Dashboard. Sign out and confirm CTA returns.
4. Open Deadlines > Calendar. Move between months, use Today, filter categories, saved deadlines, and the agenda; check mobile layout.
5. In CMS listings, select individual rows and Select all. Confirm selected count, test a non-destructive bulk action with a test draft only.
6. Toggle moon/sun from desktop and mobile. Reload to confirm preference persists. Inspect About, listing facts, CMS, forms, footer and dashboard in both themes.

Deploy only after verifying locally: `git add .`, `git commit -m "Fix UI consistency and dark mode"`, `git push`. Vercel rebuilds via existing GitHub integration. No live deployment was performed here.
