# Phase 19 — Source-linked content (8 December 2026)

> **Historical content and migration record:** The rollout sequence below describes the Phase 19 catalog update. Its migration instructions are not a general current setup procedure; check the target database's migration history first. The photo section is superseded by Phase 2B: the three attributed location images are now bundled locally, and neither builder downloads them. See [Media credits](MEDIA.md) and [Deployment](DEPLOYMENT.md).

## Deploy
1. Back up the existing database using your usual Supabase backup procedure, and export content from the CMS. Apply migrations 001–007 first.
2. Review and run `supabase/migrations/202612080008_real_content.sql` in the existing project SQL editor. It inserts eight real dated records with unique `real-` IDs and moves **only unchanged**, unsourced published seed records to draft. No DELETE, no truncation, no changes to account or submission tables. Any edited/linked/uploaded/scheduled/approved legacy records are left alone. Saved links to archived draft listings may disappear from the public shortlist, but their database records and submission history remain. Review any remaining unsourced entries in the CMS; do not misrepresent fictional opportunities as real. On repeated runs, existing real IDs are not overwritten.
3. Upload the changed files to GitHub and deploy. `supabase/seed.sql` has also been updated for future clean setups; do not rerun older seeds on the live database.
4. At the time of this rollout, acceptance called for confirming Explore content, source links, program links, closed listings, existing accounts and practice-submission labels. For current media behavior, test the bundled local photos and the local fallback rather than blocking Wikimedia.

## Source review (2026-12-08)
- Benilde Honors Scholarship and Benildean Hope Grant: [schedule](https://helpdesk.benilde.edu.ph/hc/en-us/articles/61028792416153-Scholarship-Application-Schedule), [Honors eligibility](https://helpdesk.benilde.edu.ph/hc/en-us/articles/61029458440857-Honors-Scholarship), [grant application guidance](https://helpdesk.benilde.edu.ph/hc/en-us/articles/61028787831193-Apply-for-Scholarships-and-Grants). Regular deadline January 20, 2027.
- [ICRC BI and Automation Intern](https://www.icrc.org/en/work-with-us/jobs-opportunity/bi-and-automation-intern), December 31, 2026.
- [PEMSEA careers](https://pemsea.org/careers), database, creative communications, and knowledge/evidence/youth engagement internships; December 15, 2026. Some roles are graduate-level; not every student is eligible.
- [CineMilenia](https://pia.gov.ph/press-release/dost-stii-invites-students-to-join-and-attend-the-launch-of-cinemilenia-a-film-festival-on-ai-truth-and-identity/), April 2, 2027 film submission date; launch December 11, 2026 (no published RSVP cutoff, so launch is a resource, not a calendar deadline).
- [San Juan AI training](https://www.sanjuancity.gov.ph/Makabagong_SJ_Selected_Announcement/2482/free-tesda-accredited-ai-training), December 28, 2026; first come, first served, residency and age restrictions apply.

Official resources in `src/catalog.mjs` link to TESDA, UPOU, CHED, UniFAST, QCYDO and other official program pages; rolling enrollment, expired calls and unconfirmed registration windows are not assigned fabricated deadline dates. The date-based application system does not guarantee availability until midnight; verify organizer cutoff and capacity. Source status describes the presence of a reviewed link, not accreditation, endorsement, real-time availability or eligibility. Review regularly through the CMS.

## Photographs
At the Phase 19 checkpoint, three source-specific photographs were referenced remotely and the source hosts could not be downloaded in that environment. Phase 2B superseded that delivery method: `location-qcu.jpg`, `location-benilde.jpg` and `location-sanjuan.jpg` are now bundled locally. Their creator, source, license and attribution are recorded in [MEDIA.md](MEDIA.md). The San Juan City Hall image does not imply that the government center is the training venue. Other listings may use illustrative Pexels photographs; organizer artwork is not copied without permission.

## Limits
This is a manually curated starting catalog, not an automatically synchronized feed. External image delivery and organizer availability may change. Live Supabase migration and Vercel build must be verified by the project owner. Actual applications go to the official organizer; the internal application system remains a classroom practice workflow.
