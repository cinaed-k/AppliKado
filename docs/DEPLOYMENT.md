# Development and deployment

AppliKado supports an offline/demo build and an online Supabase build. Both are static files in `dist/`; choose the build command deliberately because each build replaces that output directory.

## Prerequisites

- Node.js 22 or newer and npm.
- Use the committed `package-lock.json` to install dependencies: `npm ci`.
- A Supabase project is needed only for the online edition. See `supabase/migrations/`, `supabase/seed.sql`, and [the final release handover](FINAL-RELEASE.md) for the project's database setup and migration history. Apply only migrations that are missing from the target project, in filename order; do not rerun old migrations or seed data on an existing project without reviewing their effects.

## Environment variables

The online build reads root `.env` when present (or the build environment) and requires:

| Variable | Use | Exposure |
|---|---|---|
| `SUPABASE_URL` | Supabase project URL embedded in the online client | Public configuration |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable/anonymous browser key | Public by design; access must be constrained by Supabase policies |
| `ENABLE_GOOGLE_AUTH` | Optional browser feature flag (`true` only after Google is configured in Supabase) | Public boolean configuration |
| `AK_VAPID_PUBLIC_KEY` | Optional public key for browser push subscription setup | Public key; push remains optional |

The root `.env.example` shows the two required build values and the Google flag. Copy it to `.env` for local online builds and keep `.env` out of Git. Never place a service-role key, private VAPID key, cron secret, or other privileged value in `.env` variables consumed by the browser build. Configure those only as Supabase Edge Function secrets when the optional reminder worker is enabled. The worker's private configuration includes the VAPID private key/subject and cron authorization secret; see its source and [the final release handover](FINAL-RELEASE.md). Never publish or paste secret values into docs or issue reports.

GitHub Actions uses placeholder public Supabase values only to validate the online build; it does not connect to a real project or need production secrets.

## Offline/demo build and local development

```sh
npm ci
npm test
npm run dev
```

`npm run dev` invokes `scripts/server.mjs`, builds the offline edition and serves it on `http://127.0.0.1:3000` by default (`PORT` can select another port). Data changes made in this edition stay in browser storage for that origin. To build without starting the server, run `npm run build`; it writes the offline edition to `dist/`.

`npm start` serves the existing `dist/` in production mode and does not choose or build an edition for you. Run the desired build command before using it. The local production server supplies SPA fallback behavior; production static hosts use their own filesystem/rewrite handling.

## Online build and local preview

Configure `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` (and optional public flags) locally, then run:

```sh
npm run build:online
npm start
```

The online build validates required public configuration, emits the online client and generated seeded public route pages into `dist/`, and bundles local media. It does not apply database migrations or configure Supabase Auth. Configure the Supabase project separately, including the site URL, allowed redirect URLs, sign-in providers, database migrations, seed policy, RLS and Storage policies. Use separate test accounts and a staging project for live acceptance where possible.

## Netlify

`netlify.toml` sets Node.js 22, runs `npm run build:online`, publishes `dist/`, and adds baseline security headers. The builder also writes a `dist/_redirects` SPA fallback; Netlify's default shadowing behavior serves matching generated static files before applying that fallback. See [Netlify rewrite and shadowing behavior](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/). In the Netlify site build settings, provide `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`; add `ENABLE_GOOGLE_AUTH=true` or `AK_VAPID_PUBLIC_KEY` only when those public features are configured. Do not set service-role or other private credentials as frontend build variables. Configure the matching production Site URL and redirect URLs in Supabase Auth. Review a deploy preview and complete the live acceptance checks before using a production domain.

## Vercel

`vercel.json` runs `npm run build:online`, publishes `dist/`, adds security headers and rewrites application paths to `/index.html`. Vercel checks the filesystem before rewrites, so generated category/detail pages and assets remain addressable; see [Vercel rewrite configuration](https://vercel.com/docs/project-configuration/vercel-json#rewrites). Add the same public build variables in Vercel's appropriate environments (Development, Preview, Production) and configure matching Supabase Auth URLs. Do not add a service-role key, private VAPID key or cron secret to the frontend project environment. Use Vercel preview deployments for review and test deployed authentication against the configured Supabase project.

## GitHub Actions quality checks

`.github/workflows/quality.yml` runs on pushes and pull requests with `contents: read` permission. It uses Node.js 22 and `npm ci`, then runs `npm test`, ESLint, TypeScript checks, both builds and generated-online syntax/import checks. The online build step uses placeholder public values and performs no database operation. No production secret is required by this workflow.

The workflow is a code-quality gate, not proof of live Supabase permissions, email delivery, Storage policy behavior, domain configuration, browser accessibility, or push delivery. See [QA](QA.md) and [Production readiness](PRODUCTION-READINESS.md) for manual acceptance boundaries.

## Database and deployment safety

The migration files are the source of truth for the online schema and policies. Before changing a deployed database, identify the migrations already applied, back up the project, review the exact migration, and validate it against staging. Do not run an old guide's migration step just because it appears in a historical patch document. Never reset or reseed a live database as a shortcut. Do not present the academic demo as a production service until the live security, privacy, accessibility, and operational checks have been completed.
