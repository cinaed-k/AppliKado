# AppliKado architecture

AppliKado has two editions built from shared browser modules and a shared seeded catalog. Both are static web applications at delivery time. The online edition connects to Supabase at runtime; the offline/demo edition keeps its editable state in the current browser origin.

## Shared foundation

- `src/opportunities.json` is the seeded opportunity catalog. `src/catalog.mjs` defines catalog validation, the five public categories, and image/media helpers.
- `src/router.mjs` resolves public and application routes. `src/public.mjs` contains shared public-view helpers, and `src/render.mjs` renders the initial HTML in the Node build and supports the browser rendering path.
- Both builds emit an HTML entry shell, local JavaScript/CSS/media assets, and seeded route-specific HTML for the five categories and published seeded opportunity IDs. These pages contain meaningful title, description and catalog content before client JavaScript runs. The SPA then takes over navigation and interaction. Query-form opportunity links remain supported by the SPA; a static host cannot return different files for different query values.
- `src/media/` contains the bundled location images and other local media. Attribution and licensing details are recorded in `docs/MEDIA.md`.

## Offline/demo edition

`scripts/build.mjs` validates the local catalog and generates `dist/` for the classroom/demo edition. The build copies the modules, styles, fonts and media needed by the browser and emits public pages, demo authentication/CMS routes and fallback pages. It does not connect to Supabase.

The application reads its catalog snapshot from the built local JSON. `src/store.mjs` saves demo personas, listing edits, saved items, practice submissions and settings in origin-scoped browser storage. Data is local to that browser profile and origin; it is not shared with another device or user. Demo roles are selectable UI states and do not provide security. This edition has no live account verification, shared database, or remote publication.

For local work, `npm run dev` invokes `scripts/server.mjs`, builds the offline edition and serves it on `http://127.0.0.1:3000` by default (`PORT` can select another port). `npm run build` creates the files without starting the server. `npm start` runs the server in production mode and serves the existing `dist/`; build the desired edition first. The local server has SPA fallback behavior, so inspect generated files or use the static host configuration when checking pre-rendered route output.

## Online edition

`online/build.mjs` generates `dist/` for the online edition. It requires `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`, and copies the online client modules and Supabase browser library along with the shared catalog, renderer, styles and local media. It emits the same seeded public route pages. The browser application starts through `online/client.mjs` and uses `online/backend.mjs` for database operations.

Supabase provides:

- **Authentication:** email/password and email-link flows; Google sign-in can be enabled with `ENABLE_GOOGLE_AUTH=true` after configuring the provider in Supabase.
- **Postgres and API:** shared opportunities, profiles, saved items, practice submissions, tracker data, site values and listing history, plus views and RPCs used by the client. Exact schema and policy behavior is defined by the ordered SQL files in `supabase/migrations/`.
- **Authorization:** row-level security, grants and narrowly scoped database functions enforce access. Browser checks improve the interface but are not permission boundaries.
- **Storage:** `ak-opportunity-media` stores opportunity imagery and `ak-avatars` stores avatars under their configured policies. Public objects can be read by URL; do not store confidential documents or private student records there. Upload and management permissions are controlled by Supabase Storage policies.
- **Optional notifications:** `supabase/functions/send-reminders/` is a server-side Web Push worker. It requires private Edge Function secrets and authorized scheduling configuration; push is not required for the core site.

An anonymous/publishable key is embedded in the online browser build by design and is not a secret. Its access is constrained by database and Storage policies. Never put a Supabase service-role key, private VAPID key, cron secret, or other privileged credential in client code or build-time public variables.

Netlify and Vercel run `npm run build:online` and publish `dist/`. Their configurations also provide SPA rewrites for app routes; generated static category and detail files remain available as files. See [Deployment](DEPLOYMENT.md) for the exact commands and variables.

## Boundaries and current limitations

- The catalog is a manually maintained snapshot, not a live external feed. Review official sources and opportunity deadlines before relying on them.
- Static generated detail pages represent seeded opportunities. Database changes are read after the online client starts; pre-script HTML is the local seeded snapshot.
- The offline demo is not a secure multi-user CMS and must not hold real private account data.
- Hosting the static online frontend does not replace applying the required Supabase migrations, configuring Auth/redirect URLs, reviewing RLS/Storage policies, or testing the deployed project.

## Earlier project baseline

Earlier archive notes describe a local-only scaffold with six fixtures and no Supabase integration. They explain the historical starting point, not the current two-edition architecture. See `DEVELOPMENT_PROGRESS.md` for dated project checkpoints.
