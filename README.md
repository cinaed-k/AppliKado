# AppliKado 5.0

**Navigation and student pages:** see [STUDENT-PAGES-UPGRADE.md](STUDENT-PAGES-UPGRADE.md) for the 5.0 changes.

**Single-page application upgrade:** read `UPGRADE.md` for installation, routing, deployment and testing. Build the Supabase-connected website with `npm run build:online` before running `npm start`. The ZIP contains source files, not prebuilt `dist` or credentials.


AppliKado is a static academic CMS demonstration for Filipino students. Browse 41 fictional opportunities, compare eligibility and benefits, save a shortlist and practise applying. The separate editorial desk manages listings in the same browser.

## Open the site

With Node.js 22 or newer, run `npm run build` for the offline demo (or `npm run build:online` after installing dependencies and configuring `.env`), then run `npm start` in the project root and open http://127.0.0.1:3000. No package installation, credentials or service configuration is needed to use the bundled site. On Windows, `npm.cmd start` works when PowerShell blocks the npm script. The site expects HTTP or HTTPS.

To host it, upload the **contents of dist/** to a static host with an SPA fallback to index.html. Deploy at the domain root. Content edits in one browser stay local to that origin.

## Optional Supabase setup

The online database-backed edition is already included. Existing Supabase users should follow `UPGRADE.md`; new users should follow `docs/DEPLOYMENT.md`. The online source, database migration, fictional seed, environment template and deployment guide are already included. The optional setup script verifies the included files without overwriting them. Use a fresh Supabase project for the renamed `ak_` schema objects, or plan a separate data migration if you already have an older database. The static edition runs without Supabase. Browser-local data uses a new `applikado.v2.` namespace. Legacy unowned offline saved flags are intentionally ignored; signed-in Supabase data is unchanged.

## Five-minute class walkthrough

1. Choose **Explore opportunities**. Search for “design”, filter by location and compare deadlines.
2. Open **Island Futures Scholarship**. Save it, open **Saved**, and refresh. The shortlist persists on this device.
3. Use **Try application** with a made-up nickname. The practice submission goes to a local review queue.
4. Open **CMS demonstration** in the footer. Choose **Alex Domingo · editor** on the demo login page. The dashboard shows published listings, drafts and reviews.
5. Create a listing and save it as a draft. Publish it from **Drafts** and open Explore in another tab on the same origin. Edit or unpublish it to see the public directory update.
6. Review the practice application. Try a media description, a persona status or the homepage introduction. These changes use the same browser-local store.

Registration accepts a fictional nickname. Contact messages and practice applications stay on the device. There is no identity verification, document upload, email delivery or real application process. Clearing this site's browser data resets the demo. Dates are fictional and use the end of the stated day in Manila.

## Develop and verify

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

Lint and TypeScript are development-only dependencies. The type check covers native JavaScript modules with TypeScript’s `checkJs`. `npm run dev` builds the site and starts the local server. Run `npm run build` again after source edits and refresh. The site and build themselves have no npm dependencies.

## Project guide

| Path | Contents |
| --- | --- |
| src/opportunities.json | Fictional listing records, including the six original stable IDs |
| src/public.mjs, src/info.mjs | Public pages and student forms |
| src/admin.mjs | Editorial workspace |
| src/store.mjs, src/app.mjs | Local data overlays, actions and cross-tab updates |
| src/render.mjs, scripts/ | Static page rendering, build and local preview |
| src/fonts, src/media | Bundled licensed typography and photographs |
| test/ | Automated regression tests |
| docs/ | Design direction, architecture, media credits and browser walkthrough |
| DEVELOPMENT_PROGRESS.md | Migration details, verification and limits |

## 4.0 media upgrade
See [MEDIA-UPGRADE.md](MEDIA-UPGRADE.md) for the required additive SQL migration, uploader usage and verification limitations.
