# Phase 17 — CMS completion

> **Historical feature and migration record:** This describes the Phase 17 implementation checkpoint. Its instruction to apply migration 006 is historical and must not be repeated blindly. Check `supabase/migrations/` and the target project's applied migrations; current setup guidance is in [Deployment](DEPLOYMENT.md).

## Install

Baseline: AppliKado 16.0 Final UI Polish (includes responsive update). Apply the Phase 17 SQL migration **before** deploying these changed files. In Supabase SQL Editor create a new query, paste `supabase/migrations/202612080006_cms_completion.sql`, run it and confirm success. Do not rerun seed.sql or previous migrations. The transaction preserves current rows and existing RLS, and can be rerun. The new functions are accessible only to authenticated active editors. Then upload all supplied changed/new files to their respective paths in GitHub. Vercel should build as before. Keep `.env`, logo files and images unchanged.

## Editorial workflow

- Editorial desk → Homepage & settings: edit hero copy (first line, second-line prefix and highlighted words), select a bundled photograph, change section headings and CTA copy, and independently hide/show four sections. Refresh preview before saving; save publishes the selected configuration immediately. Preview shows the hero and a section visibility summary, not a full site replica. Existing edition label is retained as metadata.
- Editorial desk → Opportunities or Drafts: search title, organization, category or tags. Bulk selection applies to the displayed subset. Clear the search to show all entries.
- Editorial desk → Content backup: export the complete opportunity-table and site-value-table records as JSON in a single database snapshot; also export the existing listing CSV. JSON contains drafts, scheduled items and trash. Default values not stored in the table remain in application source. This is a content archive, not a full database or Storage backup. Student-account, submissions, bookmarks, authentication and tracker tables are excluded; no restoration/import tool is included. Keep the file private because unpublished editorial content is included. Download image binaries separately through Storage if needed.
- Editorial desk → Media library → Scan uploaded media: query Storage metadata for the opportunity-media bucket. Current listing references (including drafts/trash/scheduled) and all retained revision snapshots are counted. Only files with neither reference and created more than seven days ago are flagged. The scan never deletes files, and no delete policy was added. An administrator may review candidates in Supabase Storage: pause editing/uploads, re-scan, back up the file and check any external links before manual deletion. Resume editing afterwards. Bundled artwork and avatar files are outside the scan. Never delete storage rows directly with SQL.

## Acceptance checks after deployment

1. Sign in as an active editor, edit homepage heading and photo, toggle a section, preview, save. Open the public homepage in a separate signed-out browser and confirm. Restore intended text/settings if testing with temporary values.
2. Verify that existing listing creation, editing, publication, media reuse, review and trash still work. Search a known title, verify filtered bulk selection.
3. Download JSON and CSV. Inspect JSON format `applikado-content-v1`, `opportunities`, `site_values`, `exported_at`. Confirm no account or submission tables.
4. Scan media. Confirm a current or historical image is not marked as a candidate. No destructive cleanup during testing.
5. Sign in as a student and verify the editorial desk is denied; authenticated non-editor calls to either RPC must fail. Test signed-out calls too.
6. Verify mobile/tablet layout, brand switching, global search and homepage search entry.

## Validation and limits

All 83 local automated tests passed; offline build passed. Chromium fixture checks covered six page states at seven widths (320–1920px) in both themes, 84 checks without detected horizontal overflow. Tests check existing exports and source behavior, including new field validation, escaping, visibility, access controls and SQL source safeguards. Live SQL execution, actual RPC/RLS enforcement, online build and Vercel deployment were not exercised in the build environment. No automatic image deletion, database reset, paid services or new API keys.
