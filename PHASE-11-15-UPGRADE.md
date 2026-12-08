# AppliKado — phases 11–15 update

> **Historical patch notes:** This is a point-in-time patch record. Its migration, credential and upload instructions may be superseded. Do not apply it as a current upgrade procedure; use [Deployment](docs/DEPLOYMENT.md) and inspect the current migrations first.

Baseline: version 6.0 full archive + photo caption fix + 10.0 patch, not an independently retrieved GitHub checkout. Merge into the existing folder; retain `.git`, `.env` and all untouched files. Review local custom changes before replacing files.

## Before updating
1. Back up the database and record the current Git commit. The patch does not contain credentials, node_modules, dist, or your database data.
2. In the existing Supabase project, verify migrations 001–004 are installed. Run **202612070005_audit_and_sources.sql** once in SQL Editor. It adds fields, indexes and an optional editorial approval workflow, and tightens account-role changes. It does not remove existing records. Test in a separate Supabase project first if practical.
3. The old editor role still permits publishing, editing, trash and review. Only a designated administrator can change other accounts' roles/activation or approve review-requested listings. Select your own existing editor UUID in `ak_profiles` and, in a separate owner-only SQL Editor query, run:

```sql
update public.ak_profiles
set is_admin = true
where id = 'REPLACE_WITH_YOUR_EDITOR_UUID' and role = 'editor';
```

Never expose the database owner or service-role key to the frontend. If a UUID is wrong the update affects zero rows. Sign out/in after promotion.

4. Copy updated files preserving paths; run `npm install`, `npm test`, `npm run build:online`, `npm start`. Test in browser using your existing `.env`. Do not use test credentials in production. Google auth and email delivery still depend on provider/SMTP configuration. Recovery requires a valid recovery link; existing authenticated sessions cannot use the recovery page without a recovery event.
5. When tests pass, `git add .`, `git commit -m "AppliKado phases 11-15"`, `git push`. Confirm Vercel deployment. Keep existing URL configuration including `/login.html` and `/reset-password` on your real domain.

## Changes
- Public listing rendering excludes future-scheduled, trashed and draft entries independently of RLS; catalog cache invalidation uses a generation guard. Cached category changes retain results and split-list scroll. Account subrequest errors keep the navbar identity, expose retry, and block mutations until account data is reliable. Back/forward no longer forces top scrolling. Password recovery page requires the recovery event.
- Sidebar-based CMS, schedule view, reports/suggestions filter, optional review workflow, administrator-only account changes, listing CSV export (not a database backup), source URLs and manual source check attestations. Approve a requested draft before publishing; direct publish is still available for unsubmitted drafts. Revisions retain current workflow state. Current role is still editor with an administrator flag, not a new database role. No automatic external source verification, full media cleanup or complete audit log.
- Application toolkit: eligibility self-review against listing text, per-account/per-device checklist, on-demand digest of top matches, scholarship link, downloadable escaped HTML résumé (open and print to PDF), calendar `.ics` export. Worksheet is not uploaded or stored; no persistent portfolio or emailed weekly digest. Do not submit real sensitive documents to a demonstration.
- Refined type scale, reduced decorative rounding, more compact split directory, dark-mode corrections, responsive CMS sidebar and basic print styling. Existing photo captions remain removed. No new stock photographs or icon package.
- Vercel security headers for frame blocking, MIME sniffing and browser permissions. Not a full penetration test. Existing Supabase RLS is still the authority; frontend checks are secondary. Public storage remains public. No live credentials or production mutations were used in testing.

## Manual acceptance gate
Use two disposable accounts in a separate database when possible. Test sign-up/verification, password sign-in, magic links, recovery and Google (when configured); sign out and reload; verify Saved doesn't appear for guests or wait for account details. Check cross-account bookmarks, private notes, applications and uploads; verify inactive accounts are blocked. For an editor, create a fictional draft, attach images, schedule it and check public visibility, request review, approve/return using administrator, publish, edit, trash/restore and permanently delete a disposable item. Verify ordinary editors cannot change roles, approve requested drafts, or promote themselves; confirm admins cannot change their own or another administrator's status through the frontend. Export listings and calendar, download a résumé, test split pane/Back/Forward/filter scroll, dark mode, keyboard navigation and widths 390/768/1440. Check Vercel logs and network errors. No live end-to-end pass is claimed.
