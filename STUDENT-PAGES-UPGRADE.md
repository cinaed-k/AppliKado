# AppliKado 5.0 — navigation and student pages

> **Historical patch notes:** This file records the 5.0 navigation update. Its installation and migration guidance is superseded; see [the current deployment guide](docs/DEPLOYMENT.md) and [architecture guide](docs/ARCHITECTURE.md).

## Install
Stop the old server, extract the new ZIP, copy your existing `.env` into the project root, then run `npm install`, `npm run build:online`, `npm start`. Open http://127.0.0.1:3000 and refresh once (Ctrl+F5). Offline demo: `npm run build` then `npm start`.

No new SQL migration is required if you are already running 4.0 with the media migration. If upgrading from 3.0 or earlier, follow MEDIA-UPGRADE.md once to enable uploads. Existing tables, seed data, authentication, media bucket and storage policies are unchanged.

## Changes
- Removed the redundant Categories dropdown from desktop and mobile navigation. Category browsing still works in Explore; Explore stays highlighted on category and opportunity detail routes.
- Saved navigation is determined by the restored session, not by the slower profile/bookmark queries. A confirmed inactive profile hides the link. No Saved count is displayed in the navbar (the saved results page retains its count). The mobile navbar includes a bookmark shortcut. No guest navigation or private content is exposed before session restoration; private operations still require active profile verification and Supabase authorization.
- New `/deadlines` page shows published, unexpired opportunities in chronological order, grouped by month. It uses the same 60-second public catalog cache as Explore. Loading and failure states are limited to its results region. The Philippine-time closing convention is unchanged.
- New `/resources` page offers résumé, application, interview, document and opportunity-verification guidance and a checklist.
- Expanded `/about` and `/faq`, including Quezon City University, Computer Science, section SBCS1A, purpose and academic demonstration disclosure. Existing stock photography is illustrative, not a photo of the actual group. No invented team names or institutional endorsement.
- About, Resources and FAQ do not wait on account/database data. New pages use the existing SPA router and support legacy `.html` paths. Footer links were updated in both builds.

## Verification
34 automated tests passed, offline and online builds passed using dummy public configuration, and HTTP smoke checks for new and legacy routes and shared assets returned 200. The online build still exports a single HTML file. No live Supabase account was accessed; real authentication timing, uploads and visual browser interactions require local testing. Test by refreshing while signed in, clicking Saved before profile/bookmark requests finish, signing out, browsing as a guest and testing mobile width. Verify the deadlines page with a published future listing and an expired listing. Open Resources and About and use Back/Forward.
