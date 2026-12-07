import {
  esc,
  btn,
  option,
  photo, listingPhoto, uploadedPhoto, listingAlt,
  categories,
  media,
  sectionTitle,
} from "./catalog.mjs";
import { field, area } from "./info.mjs";
const tabs = [
  ["overview", "Overview"],
  ["listings", "Opportunities"],
  ["drafts", "Drafts"],
  ["taxonomy", "Categories & tags"],
  ["media", "Media library"],
  ["review", "Submission review"],
  ["users", "Demo users"],
  ["settings", "Site settings"],
];
export const editor = (s) => s.users.get(s.session)?.role === "editor";
export function editorForm(r = {}, online = false) {
  const select = (label, name, choices) =>
    `<label>${label}<select name="${name}">${choices.map(([v, l]) => option(v, l, r[name])).join("")}</select></label>`;
  return `<form id="edit" class="stack" data-id="${esc(r.id)}">${field("Opportunity title", "title", r.title)}${field("Fictional organization", "organization", r.organization)}
 ${select(
   "Category",
   "category",
   categories.map((c) => [c[2], c[1]]),
 )}${field("Philippine location", "location", r.location)}${select(
   "Format",
   "format",
   ["In person", "Hybrid", "Online", "Self-paced"].map((x) => [x, x]),
 )}${field("Application deadline", "deadline", r.deadline, "date")}
 ${area("Description", "summary", r.summary)}${area("Eligibility", "audience", r.audience)}${area("Benefits", "benefits", r.benefits)}${area("Application requirements", "details", r.details)}
 ${field("Tags, separated by commas", "tags", r.tags?.join(", "), "text", false)}<fieldset class="media-editor"><legend>Opportunity photos</legend><p>Choose a relevant cover for the directory and detail page. ${online ? "Upload up to four images, with the first used as the cover." : "The offline demo uses bundled photos; use the Supabase edition to upload your own."}</p>${select("Stock cover / fallback", "image", Object.entries(media))}<div id="stock-preview" class="stock-preview">${photo(r.image || "mangrove", "Stock cover preview")}</div>${online ? `<label>Upload cover and gallery images<input type="file" id="opportunity-images" name="media_files" accept="image/jpeg,image/png,image/webp" multiple aria-describedby="upload-help"></label><small id="upload-help">JPG, PNG or WebP · max 5 MB per image · up to 4 images. New uploads replace the existing gallery. Images are public, including draft image URLs.</small><label>Cover image description (alt text)<input name="image_alt" maxlength="160" value="${esc(r.image_alt)}" placeholder="Describe the image for screen readers"></label>${r.image_paths?.length ? `<label class="media-remove"><input type="checkbox" name="remove_media" value="yes"> Remove uploaded images and use stock cover</label>` : ""}<div id="media-preview" class="media-preview">${(r.image_paths||[]).map((path,i)=>`<figure>${uploadedPhoto(path,i?"Gallery image "+i:listingAlt(r),r.image)}<figcaption>${i?"Gallery "+i:"Current cover"}</figcaption></figure>`).join("")}</div><p id="media-status" role="status" aria-live="polite"></p>` : ""}</fieldset>
 <div class="actions"><button class="button" name="status" value="draft">Save draft</button><button name="status" value="published">${r.status==="published"?"Save published changes":"Publish listing"}</button><a href="cms.html?tab=listings">Cancel</a>${r.id?`<button type="button" class="danger-button" data-delete="${esc(r.id)}">Delete opportunity</button>`:""}</div></form>`;
}
export function cms(s, params) {
  if (!editor(s))
    return `<section class="wrap page">${sectionTitle("CMS demonstration", "Editor workspace")}<p>Choose the editor persona to manage local listings. Roles simulate permissions for this academic exercise.</p>${btn("login.html?next=cms", "Choose demo persona")}</section>`;
  let tab = params.get("tab") || "overview";
  if (!tabs.some((t) => t[0] === tab) && tab !== "edit") tab = "overview";
  const live = s.rows.filter((r) => r.status === "published"),
    drafts = s.rows.filter((r) => r.status === "draft");
  let content = "";
  if (tab === "overview")
    content = `<h2>Publishing overview</h2><div class="metrics">${[
      [live.length, "Published", "listings"],
      [drafts.length, "Drafts", "drafts"],
      [
        s.submissions.filter((v) => v.status === "Pending").length,
        "Awaiting review",
        "review",
      ],
    ]
      .map(
        ([n, l, t]) =>
          `<a href="cms.html?tab=${t}"><strong>${n}</strong>${l}</a>`,
      )
      .join("")}</div>${btn("cms.html?tab=edit", "Create opportunity")}`;
  if (tab === "listings" || tab === "drafts") {
    const list = tab === "drafts" ? drafts : s.rows;
    content = `<div class="sectionhead"><h2>${tab === "drafts" ? "Drafts" : "All opportunities"}</h2>${btn("cms.html?tab=edit", "Create opportunity")}</div>${list.map((r) => `<article class="adminrow"><div><small>${esc(r.category)} · ${esc(r.status)}</small><h3>${esc(r.title)}</h3></div><div class="actions"><a href="cms.html?tab=edit&amp;id=${esc(r.id)}">Edit</a><button data-toggle="${esc(r.id)}">${r.status === "published" ? "Unpublish" : "Publish"}</button><button class="danger-button" data-delete="${esc(r.id)}" aria-label="Delete ${esc(r.title)}">Delete</button></div></article>`).join("") || "<p>No drafts yet.</p>"}`;
  }
  if (tab === "edit") {
    const id = params.get("id"),
      row = s.rows.find((r) => r.id === id);
    content =
      id && !row
        ? "<h2>Listing unavailable</h2>"
        : `<h2>${id ? "Edit opportunity" : "Create opportunity"}</h2>${editorForm(row, s.online)}`;
  }
  if (tab === "taxonomy")
    content = `<h2>Categories & tags</h2><p>The five sections match the public navigation. Assign categories and edit tags in each opportunity.</p>${categories
      .map(([slug, name, val]) => {
        const list = s.rows.filter((r) => r.category === val);
        return `<div class="adminrow"><div><h3><a href="${slug}.html">${esc(name)}</a></h3><p>${[...new Set(list.flatMap((r) => r.tags))].map(esc).join(", ")}</p></div><small>${list.length} listings</small></div>`;
      })
      .join("")}`;
  if (tab === "media")
    content = `<h2>Media library</h2><p>These licensed photographs are bundled with the site. Update the descriptions used on listing details and editorial images.</p><div class="mediagrid">${Object.keys(
      media,
    )
      .map(
        (key) =>
          `<form class="stack" data-media="${key}">${photo(key, s.media[key])}${field("Image description", "description", s.media[key])}<button>Save description</button></form>`,
      )
      .join("")}</div>${s.online ? `<h2>Uploaded opportunity images</h2><div class="mediagrid">${s.rows.filter(r=>r.image_paths?.length).map(r=>`<article>${listingPhoto(r,listingAlt(r))}<h3>${esc(r.title)}</h3><p>${r.image_paths.length} image(s)</p>${btn("cms.html?tab=edit&id="+encodeURIComponent(r.id),"Edit images")}</article>`).join("")||"<p>No uploaded images yet.</p>"}</div>` : ""}`;
  if (tab === "review")
    content = `<h2>Submission review</h2><p>Practice applications and contact messages appear here after submission.</p>${
      s.submissions
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(
          (v) =>
            `<article class="adminrow"><div><small>${esc(v.kind)} · ${esc(v.status)}</small><h3>${esc(v.title)}</h3><p>${esc(v.name)} · ${esc(v.message)}</p></div><form data-review="${esc(v.id)}"><label>Review status<select name="status">${["Pending", "Reviewed", "Returned"].map((k) => option(k, k, v.status)).join("")}</select></label><button>Update review</button></form></article>`,
        )
        .join("") || "<p>No submissions to review yet.</p>"
    }`;
  if (tab === "users")
    content = `<h2>Demo user management</h2><p>The built-in editor stays available for the classroom walkthrough.</p>${[...s.users.values()].map((p) => `<article class="adminrow"><div><h3>${esc(p.name)}</h3><small>${esc(p.role)} · ${p.active ? "Active" : "Inactive"}</small></div>${p.id === "editor" || p.id === s.session ? "<small>Current or built-in editor</small>" : `<form data-user="${esc(p.id)}"><label>Demo role<select name="role">${["student", "editor"].map((t) => option(t, t, p.role)).join("")}</select></label><label>Status<select name="active">${option("yes", "Active", p.active ? "yes" : "no")}${option("no", "Inactive", p.active ? "yes" : "no")}</select></label><button>Update persona</button></form>`}</article>`).join("")}`;
  if (tab === "settings")
    content = `<h2>Website settings</h2><form class="stack" id="settings">${field("Edition label", "edition", s.settings.edition)}${area("Homepage introduction", "intro", s.settings.intro)}<button class="button">Save settings</button></form>`;
  return `<section class="wrap page">${sectionTitle("Browser-local CMS", "Editorial desk.")}<p>Demo editor · Changes affect this browser only.</p><nav class="tabs" aria-label="CMS sections">${tabs.map(([id, label]) => `<a ${id === tab ? 'aria-current="page"' : ""} href="cms.html?tab=${id}">${label}</a>`).join("")}</nav><div class="admincontent">${content}</div></section>`;
}
