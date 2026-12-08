# AppliKado — academic project presentation

**Developed by:** Quezon City University, BS Computer Science, SBCS1A. Add actual team names and course/instructor details before submission. AppliKado is an academic demonstration, not an official QCU service. The seeded catalog includes source-linked opportunities and demo examples; verify each listing's source and deadline. Practice submissions are classroom exercises and are not sent to organizers.

## Problem and objectives
Students often encounter opportunities across disconnected sources. AppliKado collects example scholarships, internships, competitions, events and free courses in one searchable directory. It demonstrates how a content management system can support discovery, personalization and editorial maintenance. The objective is to reduce discovery friction and help students prepare; no claim is made that sample applications reach real organizations.

## System architecture
```mermaid
flowchart LR
  B[Student or editor browser] --> V[Netlify or Vercel static SPA]
  B --> A[Supabase Auth]
  B --> P[Supabase PostgREST / RPC]
  P --> D[(PostgreSQL with RLS)]
  B --> S[Supabase Storage]
  G[GitHub source repository] --> V
```
Native JavaScript handles routes and partial rendering. Shared build modules generate seeded public category and detail pages before JavaScript starts. A publishable browser key identifies the project; Supabase session and RLS authorize online data access. Netlify or Vercel builds the static online files from GitHub. Editorial actions use Supabase directly, not a GitHub redeploy. Storage holds public listing images and optional avatars. The separate offline/demo edition uses local JSON and origin-scoped browser storage; its demo roles are not security controls.

## Database model (simplified)
```mermaid
erDiagram
  AUTH_USERS ||--|| AK_PROFILES : owns
  AUTH_USERS ||--o{ AK_SAVED : bookmarks
  AK_OPPORTUNITIES ||--o{ AK_SAVED : listed
  AUTH_USERS ||--o{ AK_SUBMISSIONS : submits
  AK_OPPORTUNITIES o|--o{ AK_SUBMISSIONS : refers_to
  AK_SUBMISSIONS ||--o{ AK_APPLICATION_TRACKER : tracks
  AUTH_USERS ||--o{ AK_APPLICATION_TRACKER : owns
  AUTH_USERS ||--o{ AK_LISTING_VIEWS : records
  AK_OPPORTUNITIES ||--o{ AK_LISTING_VIEWS : counted
```
`ak_listing_history` holds independent snapshots identified by listing ID, intentionally without a foreign key so history survives deletion. `ak_site_values` stores edition, introduction and image descriptions. The `ak_profiles` administrator flag limits account management and approval; editors retain content CRUD. `ak_submissions` keeps application records when a listing is deleted (listing reference becomes null). Storage objects are not represented as relational rows in the diagram. This is a simplified logical ERD; migrations define exact constraints and policies.

## Use cases
```mermaid
flowchart LR
  G[Guest] --> B[Browse, search, read]
  S[Student] --> B
  S --> A[Save, practice apply, checklist, profile, matching]
  E[Editor] --> C[Create, edit, publish, schedule, trash and review]
  E --> R[Request approval]
  M[Designated administrator] --> C
  M --> U[Approve drafts, manage account roles]
```

## User guide
Guests can browse Explore, Deadlines, Resources and About. Students register or sign in, personalize their profile, save items, submit practice applications, track progress, see matches and download deadline events and a résumé from the toolkit. Editors open Editorial desk from the profile menu; use Opportunities to create a draft, set the date and images, preview and publish or request review. Use the approval queue with an administrator account; use Trash to restore or permanently remove a disposable listing. Reports and suggestions are reviewed through the CMS. Administrators manage student/editor roles, but cannot grant administrator status through the frontend.

## Presentation outline (suggested slides, not a PPTX)
1. AppliKado: title, team and academic context.
2. Problem: fragmented discovery; students need a single starting point.
3. Objectives, scope and sample-content disclaimer.
4. Student walkthrough: Explore, save, dashboard and AppliMatch.
5. CMS walkthrough: create draft, preview, schedule, approval and publish.
6. Technical architecture, ERD and roles.
7. Validation, RLS, password flow, tests and known limitations.
8. Future work: production email, verification, full accessibility/security testing.

## Demonstration script (roughly 5–7 minutes)
Introduce the problem and team. Open the guest homepage and use search/filter. Show an opportunity; demonstrate that a guest must sign in to save. Use a pre-created test student to avoid email delays. Save a listing, show dashboard/matching, demonstrate a practice application and export an event. Switch to a test editor, create a sample draft, preview and submit for approval. Use the designated administrator to approve and publish the sample; return to the directory and refresh after cache expiry. Show trash/restore without deleting real records. Close with architecture and limitations. Prepare fallback screenshots from your own successful rehearsal; do not present untested features as verified.

## Backup and recovery
Record the Git commit and Vercel deployment before changes. Keep `.env` locally and Vercel variables separately; do not commit secrets. Use Supabase's available backup/export options and verify restoration in a separate project. A listing CSV is not a complete database backup; it excludes account data, private application notes, snapshots and Storage binaries. Back up media separately if needed. Revert frontend using Git/Vercel and keep additive schema changes unless a tested rollback is necessary. Do not run original seed/migrations to recover a production database. Restrict access to backups containing personal data. Document actual retention/deletion arrangements before a real public service.
