# Upgrade verification

> **Historical verification record:** These results describe an earlier upgrade and test suite. For current commands and remaining manual checks, see [Deployment](docs/DEPLOYMENT.md), [QA](docs/QA.md), and [Test acceptance](docs/TEST-ACCEPTANCE.md).

- Node automated tests: 18/18 passed (original 11 and 7 new checks).
- Offline build: 56 pages generated successfully.
- Online build: 56 pages generated successfully using the exact Supabase JS browser distribution from the supplied archive and dummy local build credentials.
- Syntax checks: generated browser entry, backend and vendor module passed.
- Static online checks: all generated HTML asset links resolved; all guest headers omit Saved; directory and landing loading regions are present.
- Database migration and seed: byte-for-byte unchanged from the provided ZIP.
- Existing accounts, published data, saved listings, and application records remain in the existing Supabase database. No migration needed.
- Browser end-to-end checks were attempted; Chromium reported ERR_BLOCKED_BY_ADMINISTRATOR when navigating to the local test server. Actual browser interactions, visual layout and live database integration must be verified on the user's computer.
- No live credentials, test credentials, dependency folders, or generated dist files are included in the ZIP.

## Manual acceptance check after upgrading

1. Open Explore while signed out; change a category, search, location and sort. The nav and filter area should remain in place, with only the result region loading/updating.
2. Click a bookmark or an open listing's application action. A sign-in/sign-up dialog should appear; no record should be created. Direct saved/contact links should request authentication.
3. Register with an authorized test email, follow the magic link, and sign in. Saved should appear in the nav. Save and unsave a listing; the button and count should update without a full catalog reload.
4. Submit a practice application and try applying again. The submitted state should prevent duplicate applications; the existing database index also rejects duplicates.
5. Sign out; Saved should disappear, and previously saved listings must not appear as bookmarked for the guest.
6. Test both narrow/mobile and desktop viewport widths, then sign in with your existing editor account and check editing/publishing.
