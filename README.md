# AppliKado

A student opportunity directory and content management system developed by Computer Science students at Quezon City University (SBCS1A).

[Live website](https://applikado.vercel.app/)

## Features

- Browse scholarships, internships, competitions, webinars and courses.
- Save opportunities, track deadlines and receive personalized recommendations.
- Prepare applications with a checklist and résumé worksheet.
- Manage listings, editorial approvals, media and homepage content through the CMS.
- Optional browser push notifications and self-service student account management.

Source-linked listings direct students to official organizers. Practice applications remain academic exercises; AppliKado is independent of the listed organizations.

## Stack

HTML, CSS, JavaScript, Supabase (PostgreSQL, Auth, Storage, Edge Functions), Vercel.

## Run locally

Requires Node.js 22 or newer.

```sh
npm ci
npm test
npm run build
npm start
```

The offline build uses browser-local demo data. To connect to Supabase, copy `.env.example` to `.env`, supply your project URL and publishable key, and run `npm run build:online` before `npm start`. Never commit `.env` or a service-role key.

## Deployment

Vercel builds `dist/` using `npm run build:online`. Apply the numbered SQL migrations in order on a new database, or apply only missing migrations to an existing database. Do not reseed a live project.

See [deployment and notification setup](docs/FINAL-RELEASE.md), [account management](docs/ACCOUNT-PRIVACY.md) and [media credits](docs/MEDIA.md).

## Repository layout

- `src/` — UI, browser modules and assets
- `online/` — live application and Supabase integration
- `supabase/` — migrations and server-side functions
- `scripts/`, `test/` — build scripts and tests
