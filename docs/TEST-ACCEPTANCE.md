# Acceptance and audit evidence

> **Point-in-time audit record:** The table below preserves the manual verification limits recorded during an earlier audit. It is not a claim about current live-service status. Current automated checks include generated-build route coverage in `test/build-routes.test.mjs`; use `npm test`, `npm run lint`, `npm run typecheck`, both build commands, and `node scripts/verify-online.mjs` for local validation. Automated local checks do not establish live Supabase or production-host behavior.

| Area | Local automated evidence | Remaining manual verification |
|---|---|---|
| Guest/catalog | visibility, route and filter unit tests | direct live deep links, split view, browser Back/Forward |
| Accounts | login next-route/error tests, profile guards, review authorization rendering | SMTP, Google, magic link, password recovery, session refresh |
| CMS | rendering, existing CRUD tests, source URL checks, static SQL policy assertions | actual migration, CRUD, role enforcement, approval trigger, revisions |
| Media | image path and validation tests | live storage uploads, MIME checks, quotas |
| Student tools | checklist page, resume HTML escaping, CSV and calendar export tests | downloaded files, print, timezone verification |
| Visual | CSS responsive rules and generated assets | mobile/tablet/desktop, keyboard, contrast and screen reader |
| Security | static review, restrictive admin policy and approval trigger; HTML escaping | two-account live RLS test and independent penetration/accessibility review |

The public URL returned homepage HTML and legacy Explore/About routes through the web fetch. Clean routes could not be retrieved by that tool. This does not prove a Vercel routing fault: JavaScript execution was not available. Direct DNS from the build environment failed; Chromium navigation was blocked by administrator policy, even with mocked requests. No production sign-in, writes or database connection was attempted. The code baseline came from delivered version archives, not a verified live GitHub revision. See PHASE-11-15-UPGRADE.md for manual acceptance steps.
