# AppliKado 6.0 — Dashboard and editorial management

> **Historical patch notes:** This file records an earlier release and migration state. Do not apply its migration or installation steps to the current project without checking the target database's migration history. See [Deployment](docs/DEPLOYMENT.md) and [Final release](docs/FINAL-RELEASE.md).

This release retains the existing Supabase database, SPA, listing media, and Vercel configuration. It adds a student dashboard, practice application history, self-service profile settings, category-interest recommendations, and device-local recently viewed listings. Profile avatars use initials; custom avatar uploads and new password or OAuth authentication modes are not included.

## Required database migration
Run ONLY `supabase/migrations/202612070003_student_profiles.sql` in the existing Supabase project's SQL Editor. It adds university, course, year level and interests to profiles, and a narrow self-update RPC that cannot change roles or account activity. Existing records are not reset. The original schema and media migrations must already be installed. Do not rerun seed.sql.

## Update GitHub and Vercel
Copy the contents of this archive's AppliKado directory over your existing local Git working folder, preserving its hidden `.git` directory and actual `.env` file. No real environment file is included. From the existing repository, run `npm install`, `npm test`, `npm run build:online`, then `npm start`. After local checks, `git add .`, `git commit -m "Add student dashboard and editorial controls"`, `git push`. Vercel automatically rebuilds on a push to the production branch if connected and authorized. Build settings and public Supabase variables remain unchanged.

## Publishing and permanent deletion
Online create/publish/edit operations use Supabase `ak_opportunities` insert/update; only active editors can write. The Opportunities and Drafts tabs have Delete buttons, and the edit form also offers deletion. A confirmation explains consequences. Delete uses the record revision to avoid deleting a concurrently edited record. On deletion, dependent bookmarks cascade away; application records retain their titles and statuses but lose the listing reference. Uploaded image objects are NOT automatically deleted from Storage (to avoid accidental deletion of shared files); an administrator can remove unused images manually. Unpublish is the reversible alternative.

## Manual checks on your own project
1. Sign in using a fresh magic link. Confirm the dashboard is shown. Check returning to a protected listing after signing in.
2. Edit profile and reload. Check profile name, interests and recommendation ordering. Check that a student cannot promote themselves to editor.
3. Save a listing and submit a practice application. Verify dashboard counts, saved deadlines and application history. Review an application as an editor; reload the student's account to see the updated status.
4. As an active editor, create a test draft, publish, edit and delete it. Confirm rows in Supabase Table Editor. Ensure a separate guest session cannot see it after removal (allow the existing 60-second cache to expire or refresh).
5. Check direct URLs `/dashboard`, `/profile`, `/applications`, `/cms` on Vercel. Verify mobile layout and sign-out.

The new account pages are for the online edition; offline mode remains a classroom demo. Actual database migration, Vercel deployment and live browser interaction must be tested on your own accounts.
