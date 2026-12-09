# Account management

## Deployment

For the existing AppliKado project, the project owner reports migration 011 and the `delete-account` Edge Function are deployed. Check the Supabase migration ledger before changing the database. The private-avatar frontend requires the new migration 012; apply it once if it is missing. Never reapply an already recorded migration or run `seed.sql` as an upgrade step.

1. Back up the existing Supabase database and inspect its migration ledger. For an existing installation with 011 recorded, apply `supabase/migrations/202612090012_private_avatars_and_hope_grant.sql` once if it is missing. For a new installation, apply migrations in order through 012. Do not run `seed.sql` against an existing database.
2. For a new installation or if the function is missing, in the same Supabase project's Edge Functions dashboard create a function named `delete-account`. Paste the full contents of `supabase/functions/delete-account/index.ts` into its editor and deploy. Alternatively, from an already-linked project directory run `supabase functions deploy delete-account`. Keep JWT verification enabled initially. If the gateway rejects valid modern signing-key tokens before the handler runs, disable the legacy gateway check only for this function; the handler independently authenticates every POST via Auth `getUser(token)` and requires fresh password verification. Do not disable Auth verification in the handler.
3. The worker uses Supabase's automatically provided `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. Do not paste the service role key into Vercel's browser settings, GitHub, frontend source or the function body.
4. Upload the frontend files and let Vercel deploy. Test with a disposable student account, never an important account. No separate function is needed for JSON export.

## Behavior

My Profile → Account management lets a signed-in user export their own stored records as JSON. The export excludes authentication secrets, notification endpoints/keys, avatar binaries, and device-only checklists. The deletion function verifies the current user and password, requires exact `DELETE`, disables the account and push subscriptions, removes personal avatar objects via the Storage API, then hard-deletes the authentication user. Foreign keys cascade to the profile, bookmarks, submissions, tracking, views and notification records. Historical editorial actor links are anonymized. Published content is retained. Local account-specific recent views and checklists are removed on the initiating device when deletion succeeds.

Self-service deletion is limited to student accounts (including inactive students). Editors and administrators need project-owner assistance; shared storage ownership must be reviewed and reassigned where appropriate, not deleted blindly. If using Google or email-link sign-in without a password, use the existing password recovery flow first. Email delivery must be configured.

If deletion fails after preparation, the account remains inactive with deletion pending; sign in and retry from the account screen, or contact the project owner. Do not reactivate a pending account without reviewing the cleanup state. A network timeout is not proof that deletion failed. Backups, provider logs, copies of previously viewed avatar images and local data on other devices may persist under their respective retention policies. Avatar links expire after one hour, and deleting an avatar removes the stored object.

## Acceptance checks

- Register a disposable student; save a listing, submit a practice application, upload a profile photo, and optionally enable notifications.
- Export and inspect the JSON. Verify no other account's records or notification secrets appear.
- Wrong password, missing token and incorrect confirmation must not delete anything.
- Confirm deletion and inspect Auth, the student's rows, Storage and notification subscriptions in the dashboard. Verify the student cannot sign in again and public opportunities remain.
- Verify editor accounts cannot self-delete and that an inactive student can retry a pending cleanup.

Automated tests mock the Edge Function and check the UI and SQL contract. They do not execute the SQL against a live database or verify actual Supabase delivery. The project owner must complete the acceptance checks.
