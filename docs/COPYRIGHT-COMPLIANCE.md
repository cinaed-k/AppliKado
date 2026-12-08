# Phase 19.1 — Media rights and reliable location photographs

## Installation
1. Back up the existing database. Run only `supabase/migrations/202612080009_media_rights.sql` after Phase 19.0's migration. The new column and trigger preserve existing records and attachments. Existing files without credits remain visible and are flagged for manual review. The trigger validates new associated paths and attribution metadata, not the truth of an editor's rights assertion. It does not prevent directly uploaded orphan objects in Storage; retain existing editor access controls and manually audit the library.
2. Upload all changed files to their corresponding GitHub paths in one commit. No branding files are replaced. The online build attempts to fetch the three fixed Wikimedia originals into dist/media in parallel, with a 12-second timeout. If fetching fails, the image element tries the official remote original, then the existing local stock fallback. Attribution identifies the fallback possibility. The default campus hero now means QCU campus; other hero selections are unchanged.
3. Open `/credits`, `/about`, the two Benilde listings and the San Juan training listing. Verify the location photo actually appears. If the build cannot reach Wikimedia, use the manual steps below. The Phase 19.0 catalog migration must have been run for the real listings to appear.

## Permanent local photos (recommended)
The working environment could not retrieve the original image binaries, so the patch includes a downloader and not the photographs themselves. A successful deployment download places originals in the deployed build but not in GitHub. For stable, offline-capable source copies, use the original-file link on each Wikimedia Commons page, save as JPEG (do not merely rename a PNG), and upload to `src/media/` with these exact names:

| Destination | Original file page | Author |
| --- | --- | --- |
| location-qcu.jpg | https://commons.wikimedia.org/wiki/File:Novaliches_Quezon_City_District_Metro_Manila_17.jpg | Gdfrdymldo1999 |
| location-benilde.jpg | https://commons.wikimedia.org/wiki/File:De_La_Salle_-_College_of_Saint_Benilde,_Malate,_Manila,_Nov_2026.jpg | Ralff Nestor Nacor |
| location-sanjuan.jpg | https://commons.wikimedia.org/wiki/File:San_Juan_City_Hall,_Metro_Manila,_Oct_2026.jpg | Ralff Nestor Nacor |

All three are CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Keep the credits page, license link, source, author and indication of resizing/cropping. Do not imply sponsorship. If making modified image derivatives, distribute them under the same or compatible license. Check other depicted rights separately.

Alternative for local developers: `node scripts/location-photos.mjs` downloads to src/media. Commit the resulting JPEGs. `AK_SKIP_LOCATION_DOWNLOAD=1` disables optional build-time network access. The downloader tests use synthetic JPEG-signature fixtures, not live images.

## Editorial procedure
- Summarize announcements in original wording, provide source links and check dates and eligibility. Do not reproduce organizer artwork or photos just because they are online.
- For each new upload/reuse, confirm permission, creator, public original source, and license. A batch must share the same creator/source/license; use a single image for mixed-source situations. Existing image credits can be added using the same fields and confirmation. Never put private permission records in public metadata. Keep private proof separately.
- Rights holders may use the signed-in Contact form at `/contact?copyright=1`. The Reports & suggestions CMS tab recognizes the copyright subject prefix. If sign-in is unavailable, the credits page points to project maintainers/QCU team; before a public release arrange a monitored, public contact address that does not require an account. Do not publish private information in GitHub issues. This is a manual procedure, not an automated takedown service.
- Review promptly, record the decision, temporarily unpublish when appropriate, remove or replace unauthorized material, and respond to the rights holder. Because storage files are publicly accessible even in draft, unpublishing alone does not revoke direct image URLs; an authorized admin must review and remove disputed storage objects when warranted (including historic references). Preserve evidence privately as appropriate.
- Search IPOPHL's official trademark tools (https://www.ipophil.gov.ph/trademark/trademark-online-tools/) and WIPO's Global Brand Database (https://www.wipo.int/en/web/global-brand-database) for AppliKado, similar spellings and similar logos in relevant services. An ordinary web search is not clearance. No formal trademark clearance has been completed.

## Acceptance checks
- Test new upload without rights (must reject), with rights (save), reuse, removing photos, editing legacy records and revising a historical draft. Confirm public credits, content backup and history. Run SQL on staging first if possible.
- Check public credits route, mobile/dark readability and contact flow with a signed-in student; review message in CMS.
- Verify image file HTTP status and content type. Confirm exact local image names and fresh Vercel deployment. No full live database, live image transfer, or online dependency build was verified in this environment.
