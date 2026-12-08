# AppliKado 4.0 — media upgrade

> **Historical patch notes:** The steps below describe the 4.0 media migration and old `npm install` workflow. They are not current setup instructions. Current local media is bundled; see [Media credits](docs/MEDIA.md) and [Development and deployment](docs/DEPLOYMENT.md). Check applied migrations before any database change.

## Existing Supabase project (one-time setup)
1. Back up your existing project if needed. Open the **AppliKado** project in Supabase, then **SQL Editor → New query**.
2. Open `supabase/migrations/202612070002_opportunity_media.sql` from this ZIP, copy the complete SQL, paste into the editor and Run. Do not rerun the original schema or seed. This migration adds two columns and a public image bucket, and changes stock photos for a small set of untouched fictional seed records (revision 1 only). It does not delete existing rows or accounts. Fresh projects first run the original migration, then the media migration, then the optional seed.
3. Under Storage, verify `ak-opportunity-media` exists. It is public for image delivery; upload is restricted to active editor accounts by RLS. Allowed stored type: WebP, 5 MB per object. Do not upload private documents, ID cards, application forms, or sensitive personal images. Even a draft's uploaded image URL is public.
4. Copy the existing `.env` into the new folder. Run `npm install`, `npm run build:online`, then `npm start`. Open http://127.0.0.1:3000 and refresh once.

## Using the editor
Sign in with an active editor account, open Editorial desk → Create opportunity. Select a stock fallback and up to four JPG, PNG or WebP images (each 5 MB max). First selected image is the cover; others appear in the detail gallery. Describe the cover for screen readers. Preview before saving a draft or publishing. Images are decoded and resized to a maximum long edge of 1600 px, then encoded as WebP. Upload begins on save/publish, with progress text. Choose new images to replace the whole gallery; tick Remove uploaded images to return to the bundled stock photo. Existing uploaded images remain when editing text only. The media library lists uploaded covers and links to edit the corresponding listings.

Photos are served from the same configured Supabase project's public bucket. If loading fails, a bundled fallback image is shown. Old listings without the new fields still render, and offline demo retains the bundled stock selector only. No service-role key is needed.

## Maintenance and limitations
Images use immutable random filenames. Replacing/deleting a listing or a failed upload/database write may leave unreferenced files in Storage. An administrator can remove unreferenced objects manually after comparing names with `ak_opportunities.image_paths`; never remove referenced files. There is no automatic deletion to avoid breaking other listings. Public buckets are not appropriate for confidential files. The browser validates input and encodes WebP; bucket RLS and MIME/size restrictions also apply. This is image-only, not video/PDF upload.

The available nine licensed stock photographs were visually inspected and reused with better matching and photo layouts; new stock downloads were blocked by the build environment. No external image hotlinks are used. See `docs/MEDIA.md` for credits. Uploaded images are the responsibility of editors; use only authorized photos.

## Manual live test after migration
- Guest and student cannot upload; active editor can upload JPG/PNG/WebP and publish.
- Try invalid file, over 5 MB, five files, and a corrupted image. Confirm the form stays open on failure.
- Open a published detail page in another browser as a guest: cover and gallery load, and directory cards show the cover. Reload and test old listings and legacy routes.
- Edit text without selecting files: existing gallery remains. Replace gallery and then remove uploads; stock fallback works. Test inactive editor against direct Storage upload.
- Confirm no login flash and no document reload during navigation.

Automated tests and builds do not connect to a live Supabase project. Execute the migration and live tests yourself before deployment.
