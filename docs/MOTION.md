# Optional motion layer — subsystem revisions 20.1–20.3

> **Historical subsystem notes:** These patch-by-patch upload instructions describe motion-layer revisions, not application releases. The current application version is `20.0.0` in `package.json`; `src/motion.mjs` reports motion subsystem revision `20.3`. Do not replace current application files by following an old patch sequence. See [the README](../README.md) and [Architecture](ARCHITECTURE.md).

Based on 20.0 (reconstructed from the supplied project and subsequent patches). No database migration or new dependency. The animation reference is Prince IT Solutions; this is an original adaptation, not a reproduction of its assets or exact effects. Its live animations could not be viewed from the development environment.

Upload `src/motion.mjs`, `src/styles.css`, `src/render.mjs`, `online/build.mjs` and `test/motion.test.mjs` to the same paths. The motion module is loaded independently in both editions, so a missing optional script cannot block login or data loading. The existing browser application, service worker, images and database are unchanged. If the stylesheet has been independently customized since 20.0, append only the motion block rather than replacing it. If build files have independent edits, merge the script inclusion and online module list addition manually.

- One-time hero introductions, section entrances and staggered cards on the public homepage, About and Resources.
- Real editorial chart bars animate when in view; labels and values remain accurate and static.
- Pointer-only card lift and photo zoom; short button feedback. No automatic video, parallax, scroll hijacking or perpetual decorative loops.
- Motion uses transforms and opacity only, with IntersectionObserver and one batched mutation observer for SPA rendering. Reduced motion is honored, hidden tabs stop active animations, and keyboard focus cancels motion on the focused element. Content stays visible without the optional script.
- Test: npm test; npm run build; npm run build:online (requires configured Supabase environment and installed dependencies). Then check home scrolling, About, Resources, editorial charts, reduced motion and login in a Vercel preview.

## 20.2 — smoother, more deliberate motion

Apply over 20.1. Replace `src/motion.mjs` and `src/styles.css` (or append the supplied 20.2 CSS addition to a customized 20.1 stylesheet). The existing module imports/build integration from 20.1 are required; do not replace application, auth, or database modules. Tests and docs can be uploaded to their original paths.

Desktop entrance durations: text 1000 ms, photographs 1250 ms, section/card reveals 900 ms, chart bars 1150 ms. Compact screens use 680–850 ms. Stagger is capped at 525 ms on desktop. Backwards fill holds the starting frame during the delay; the previous `fill:none` could show content at its resting position and then jump back at the start. The observer starts near the viewport; items already scrolled past do not animate. Cards within each section have their own stagger. Added entrances for AppliMatch, the student dashboard and editorial KPI cards. Hover-only effects are longer and slightly more visible. Focus, reduced-motion, and background-tab safeguards remain. The site never depends on an animation completing to navigate or load data.

Validation: 115 Node tests, offline build, 160 responsive home/about fixture checks plus 24 direct Chromium animation checks (delayed keyframes, timing, focus, reduced motion, charts). These are reconstructed-source and fixture checks, not a live Vercel benchmark; performance on the user's actual PC and online build remain unverified. No new dependencies or database migrations.

## 20.3 — site-wide motion

Apply over 20.2 (which requires 20.1's independent motion script integration). Replace `src/motion.mjs` and `src/styles.css`; if the stylesheet has local customizations, append only the 20.3 CSS addition. Upload the updated test and documentation optionally. No database, logo, asset, routing or build changes.

- Explore, all five category pages and Saved: animate introductory copy, category tabs, result rows, official resources, and first split-detail content. The scroll containers themselves remain still.
- Deadlines: reveal month headings, summary and deadline rows as they enter the viewport.
- Opportunity details: stagger headings, photo, gallery and facts. A different standalone opportunity ID gets a new entrance.
- Calendar: introduce heading, month and agenda; the date grid and controls remain stationary and interactive.
- Dashboard, AppliMatch, applications, profile, onboarding, notifications, toolkit, organizations, FAQs, contact, policy, sign-in and recovery pages receive appropriate entrances. CMS charts remain animated; non-overview section headings also reveal. Do not animate editor forms or individual calendar cells.
- Filter/search, selection, saving, pagination and calendar controls cancel motion in the affected region and suppress further entrances there for the current route. Maximum 12 simultaneous JS animations; excess targets display immediately. Reduced motion, focus cancellation, hidden-tab cleanup and no continuous effects remain.

Validation: 117 Node tests and offline build passed. Chromium checked 17 actual template fixtures at 390px (dark) and 1440px (light), with reduced-motion toggling, no horizontal overflow detected, and cancellation/no replay after filter interaction (142 checks). Fixture deadlines were shifted to future dates to keep the test deterministic relative to the current catalog. No live Vercel, Supabase or physical-device performance verification was performed. Online dependency install/build remains unverified. Test the deployed site on your own PC before final submission.
