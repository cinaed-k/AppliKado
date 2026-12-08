# Upgrade to AppliKado 5.0

> **Historical guide:** This describes the AppliKado 5.0 project state and its former single-file SPA build. It is retained as a history record; its `npm install` and one-`index.html` instructions are superseded. For the current 20.0.0 application, use [README.md](README.md), [Architecture](docs/ARCHITECTURE.md), and [Development and deployment](docs/DEPLOYMENT.md). Do not apply this guide as an upgrade procedure.

This release replaces the multiple-document website with a native JavaScript single-page application (SPA). Both builds export only `dist/index.html`. The application router handles clean URLs and older `.html` links. No new framework or package is required.

## Install on Windows
1. Stop the old server (Ctrl+C in CMD), extract this ZIP into a new folder, and copy your old `.env` into the new `AppliKado` folder. Do not copy the old `dist` or `node_modules`.
2. Open CMD in the new project root. Run `npm install`, then `npm run build:online`, then `npm start`.
3. Open `http://127.0.0.1:3000/` and test sign-in. Use Ctrl+F5 once to replace old browser assets if needed.

## Database and hosting
The five `ak_` tables, migration, seed, RLS policies and publishable key format remain unchanged. No SQL or seed rerun is necessary. Existing email callback `/login.html` is still a valid virtual route, so keep your Supabase allowlist intact. Netlify receives the generated `_redirects` SPA fallback. Other hosts must serve `index.html` for application routes while serving existing assets normally. Deploy at the domain root, not a subdirectory. The local Node server already provides the fallback.

## Behavior
- Sticky responsive navbar, active route links, account avatar, profile menu and sign-out. Categories remain inside Explore. See STUDENT-PAGES-UPGRADE.md for the current navbar and new pages.
- A neutral loading state hides guest buttons until Supabase resolves the session. Session metadata appears before profile and private-list requests finish. Private operations still wait for verified active profile data and database security policies.
- All internal routes use history navigation; browser Back/Forward and direct old links are supported. The only normal full-page navigation is opening an external page, manually refreshing, or following an authentication email.
- Public directory rows are cached in memory for 60 seconds, shared by category views and eligible detail views; CMS listing writes invalidate the cache. Manual refresh or retry requests fresh data. Other devices' edits may take up to 60 seconds to appear during SPA navigation.
- The offline demo also uses virtual routes, while keeping its local persona data separate from Supabase.

## Verify on your PC
Refresh as an existing member; the navbar should show neutral placeholders then your profile, never flash sign-in buttons. Navigate Home, Explore, Categories, Details, Saved, Profile and CMS. Back/Forward should restore the route without a document reload. In a private window, verify Saved is absent and clicking Save or Apply prompts for sign-in or registration. Check at mobile width. Sign out and ensure private links disappear. Check an old `/listing-...html` bookmark and `/login.html` email callback.

## Test limits
Node automated tests and both build outputs were checked with dummy public credentials. The live Supabase project was not accessed. Chromium launched but navigation was blocked by the environment (ERR_BLOCKED_BY_ADMINISTRATOR), so the full browser interaction and real login/email workflow must be tested locally. Deep links require JavaScript and a correctly configured SPA hosting fallback; route-specific pre-rendered HTML/SEO is no longer provided.

## 4.0 media upgrade
Before uploading images, run the one-time migration described in [MEDIA-UPGRADE.md](MEDIA-UPGRADE.md). Existing accounts and listings are retained.
