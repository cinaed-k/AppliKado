import {settingsEditor,backupPage,mediaAuditPage} from "./cms-tools.mjs";
import {
  imageRightsFields, esc,
  btn,
  option,
  photo, listingPhoto, uploadedPhoto, listingAlt,
  categories,
  media,
  sectionTitle, closed,
} from "./catalog.mjs";
import { field, area } from "./info.mjs";
const tabs = [
  ["overview", "Overview"], ["publishing", "Publishing schedule"], ["approvals", "Editorial approvals"],
  ["listings", "Opportunities"],
  ["drafts", "Drafts"],
  ["taxonomy", "Categories & tags"],
  ["media", "Media library"],
  ["review", "Submission review"], ["reports", "Reports & suggestions"],
  ["users", "Demo users"],
  ["settings", "Homepage & settings"], ["backup", "Content backup"],
  ["trash", "Trash"], ["history", "Revision history"],
];
export const editor = (s) => s.users.get(s.session)?.role === "editor" && s.users.get(s.session)?.active !== false;
export function editorForm(r = {}, online = false, library=[]) {
  const select = (label, name, choices) =>
    `<label>${label}<select name="${name}">${choices.map(([v, l]) => option(v, l, r[name])).join("")}</select></label>`;
  return `<form id="edit" class="stack" data-id="${esc(r.id)}">${field("Opportunity title", "title", r.title)}${field("Organizer / organization", "organization", r.organization)}
 ${select(
   "Category",
   "category",
   categories.map((c) => [c[2], c[1]]),
 )}${field("Philippine location", "location", r.location)}${select(
   "Format",
   "format",
   ["In person", "Hybrid", "Online", "Self-paced"].map((x) => [x, x]),
 )}${field("Application deadline", "deadline", r.deadline, "date")}
 ${online?`<label>Official source URL (optional)<input name="source_url" type="url" maxlength="1000" value="${esc(r.source_url)}" placeholder="https://..."></label><label>Source checked<select name="source_reviewed">${option("no","Not checked","no")}${option("yes","I have independently checked this source","no")}</select></label><small>Existing source check: ${r.source_checked_at?esc(new Date(r.source_checked_at).toLocaleDateString()):"None"}. Confirm the original source and summarize in your own words.</small><label>Publish on (optional, Manila time)<input name="publish_at" type="datetime-local" value="${r.publish_at?esc(new Date(Date.parse(r.publish_at)+8*3600000).toISOString().slice(0,16)):""}"></label><p>Use **bold** and line breaks for formatting. Preview before publishing.</p>`:""}${area("Description", "summary", r.summary)}${area("Eligibility", "audience", r.audience)}${area("Benefits", "benefits", r.benefits)}${area("Application requirements", "details", r.details)}
 ${field("Tags, separated by commas", "tags", r.tags?.join(", "), "text", false)}<fieldset class="media-editor"><legend>Opportunity photos</legend><p>Choose a relevant cover for the directory and detail page. ${online ? "Upload up to four images, with the first used as the cover." : "The offline demo uses bundled photos; use the Supabase edition to upload your own."}</p>${select("Stock cover / fallback", "image", Object.entries(media))}<div id="stock-preview" class="stock-preview">${photo(r.image || "mangrove", "Stock cover preview")}</div>${online ? `<label>Upload cover and gallery images<input type="file" id="opportunity-images" name="media_files" accept="image/jpeg,image/png,image/webp" multiple aria-describedby="upload-help"></label><small id="upload-help">JPG, PNG or WebP · max 5 MB per image · up to 4 images. New uploads replace the existing gallery. Images are public, including draft image URLs.</small><label>Cover image description (alt text)<input name="image_alt" maxlength="160" value="${esc(r.image_alt)}" placeholder="Describe the image for screen readers"></label>${r.image_paths?.length ? `<label class="media-remove"><input type="checkbox" name="remove_media" value="yes"> Remove uploaded images and use stock cover</label>` : ""}<div id="media-preview" class="media-preview">${(r.image_paths||[]).map((path,i)=>`<figure>${uploadedPhoto(path,i?"Gallery image "+i:listingAlt(r),r.image)}<figcaption>${i?"Gallery "+i:"Current cover"}</figcaption></figure>`).join("")}</div><label>Reuse uploaded cover<select name="reuse_media"><option value="">Keep current / upload new</option>${library.map(x=>option(x.path,x.title)).join("")}</select></label>${imageRightsFields(r)}<p id="media-status" role="status" aria-live="polite"></p>` : ""}</fieldset>
 <div class="actions">${online?'<button type="button" data-preview>Preview listing</button>':""}<button class="button" name="status" value="draft">Save draft</button><button name="status" value="published">${r.status==="published"?"Save published changes":"Publish listing"}</button><a href="cms.html?tab=listings">Cancel</a>${r.id?`<button type="button" class="danger-button" data-delete="${esc(r.id)}">Delete opportunity</button>`:""}</div></form>`;
}
export function cms(s, params) {
  if (!editor(s))
    return `<section class="wrap page">${sectionTitle("CMS demonstration", "Editor workspace")}<p>Choose the editor persona to manage local listings. Roles simulate permissions for this academic exercise.</p>${btn("login.html?next=cms", "Choose demo persona")}</section>`;
  let tab = params.get("tab") || "overview";
  if ((!tabs.some((t) => t[0] === tab) && tab !== "edit")||(!s.online&&["trash","history","backup"].includes(tab))) tab = "overview";
  const live = s.rows.filter((r) => r.status === "published"&&!r.trashed_at&&(!r.publish_at||Date.parse(r.publish_at)<=Date.now())),
    drafts = s.rows.filter((r) => r.status === "draft"&&!r.trashed_at);
  let content = "";
  if (tab === "overview")
    content = `<h2>Publishing overview</h2><div class="metrics">${[
      [live.length, "Published", "listings"],
      [drafts.length, "Drafts", "drafts"],
      ...(s.online?[[s.metrics?.member_views??"—","Member listing-days viewed","listings"],[s.metrics?.students??"—","Students","users"],[s.metrics?.saved??"—","Saved bookmarks","listings"],[s.metrics?.applications??"—","Practice applications","review"]]:[]),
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
  if(tab==="approvals")content=`<h2>Editorial approvals</h2><p>Editors can submit a draft for review. Requested or returned drafts cannot be published until a designated administrator approves them. Existing direct publishing remains available for other listings.</p>${s.rows.filter(r=>!r.trashed_at&&["requested","changes_requested","approved"].includes(r.review_state)).map(r=>`<article class="adminrow"><div><h3>${esc(r.title)}</h3><small>${esc(r.review_state.replaceAll("_"," "))}</small></div><div class="actions"><a href="/cms?tab=edit&id=${encodeURIComponent(r.id)}">Edit</a>${s.users.get(s.session)?.is_admin&&r.review_state==="requested"?`<button data-approve="${esc(r.id)}">Approve</button><button data-request-changes="${esc(r.id)}">Request changes</button>`:""}</div></article>`).join("")||"<p>No listings in the review workflow.</p>"}`;
  if(tab==="publishing")content=`<h2>Publishing schedule</h2><p>Scheduled listings remain hidden until the specified time. All dates are displayed in Manila time.</p>${s.rows.filter(r=>!r.trashed_at&&r.status==="published"&&r.publish_at&&Date.parse(r.publish_at)>Date.now()).sort((a,b)=>a.publish_at.localeCompare(b.publish_at)).map(r=>`<article class="adminrow"><div><h3>${esc(r.title)}</h3><small>${esc(new Date(r.publish_at).toLocaleString("en-PH",{timeZone:"Asia/Manila"}))}</small></div><a href="/cms?tab=edit&id=${encodeURIComponent(r.id)}">Edit schedule</a></article>`).join("")||"<p>No scheduled publications.</p>"}`;
  if (tab === "listings" || tab === "drafts") {
    const query=(params.get("q")||"").trim().slice(0,120);
    const all=tab === "drafts" ? drafts : s.rows.filter(r=>!r.trashed_at);
    const list=all.filter(r=>[r.title,r.organization,r.category,...(r.tags||[])].join(" ").toLowerCase().includes(query.toLowerCase()));
    content = `<div class="sectionhead"><h2>${tab === "drafts" ? "Drafts" : "All opportunities"}</h2>${btn("cms.html?tab=edit", "Create opportunity")}${s.online?'<button data-export-listings>Export CSV</button>':""}</div>${s.online?`<form id="cms-list-search" class="cms-list-search"><input type="hidden" name="tab" value="${tab}"><label>Search editorial listings<input type="search" name="q" value="${esc(query)}" maxlength="120" placeholder="Title, organization, category or tag"></label><button>Search</button><a href="/cms?tab=${tab}">Clear</a><span>${list.length} of ${all.length} listings</span></form>`:""}${s.online?'<form id="bulk-listings"><label>Selected action<select name="operation"><option value="publish">Publish</option><option value="draft">Unpublish</option><option value="trash">Move to trash</option></select></label><button>Apply to selected</button><label class="bulk-select-all"><input type="checkbox" data-select-all> Select all shown <span id="selection-count" aria-live="polite">(0 selected)</span></label></form>':""}${list.map((r) => `<article class="adminrow listing-adminrow">${s.online?`<label class="bulk-select" title="Select ${esc(r.title)}"><input form="bulk-listings" type="checkbox" name="selected" value="${esc(r.id)}" aria-label="Select ${esc(r.title)}"></label>`:""}<div class="admin-listing-text"><small>${esc(r.category)} · ${esc(r.status)}${r.publish_at&&Date.parse(r.publish_at)>Date.now()?" · Scheduled":closed(r.deadline)?" · Closed":""}${r.review_state&&r.review_state!=="none"?" · "+esc(r.review_state.replaceAll("_"," ")):""}</small><h3>${esc(r.title)}</h3></div><div class="actions"><a href="cms.html?tab=edit&amp;id=${esc(r.id)}">Edit</a><button data-toggle="${esc(r.id)}"${["requested","changes_requested"].includes(r.review_state)?" disabled":""}>${r.status === "published" ? "Unpublish" : "Publish"}</button>${s.online&&r.status==="draft"&&[undefined,"none","changes_requested"].includes(r.review_state)?`<button data-request-review="${esc(r.id)}">Request review</button>`:""}<button class="danger-button" data-delete="${esc(r.id)}" aria-label="Delete ${esc(r.title)}">${s.online?"Move to trash":"Delete"}</button></div></article>`).join("") || "<p>No matching listings.</p>"}`;
  }
  if(tab==='trash'&&s.online)content=`<h2>Trash</h2><p>Restore as draft. Permanent deletion removes bookmarks and cannot be undone through this interface.</p>${s.rows.filter(r=>r.trashed_at).map(r=>`<article class="adminrow"><h3>${esc(r.title)}</h3><div class="actions"><button data-restore="${esc(r.id)}">Restore draft</button><button class="danger-button" data-permanent="${esc(r.id)}">Permanently delete</button></div></article>`).join('')||'<p>Trash is empty.</p>'}`;
  if(tab==='history'&&s.online)content=`<h2>Recent listing revisions</h2><p>Last 100 listing changes. Restoring a revision creates a draft and requires a current listing.</p>${(s.history||[]).map(v=>`<article class="adminrow"><div><h3>${esc(v.snapshot?.title||v.listing_id)}</h3><small>${esc(v.action)} · ${esc(new Date(v.occurred_at).toLocaleString())} · ${esc(s.users.get(v.actor)?.name||'System')}</small></div>${v.action==='UPDATE'&&s.rows.some(r=>r.id===v.listing_id&&!r.trashed_at)?`<button data-revision="${esc(v.id)}">Restore as draft</button>`:''}</article>`).join('')||'<p>No revisions recorded yet.</p>'}`;
  if (tab === "edit") {
    const id = params.get("id"),
      row = s.rows.find((r) => r.id === id);
    content =
      id && !row
        ? "<h2>Listing unavailable</h2>"
        : `<h2>${id ? "Edit opportunity" : "Create opportunity"}</h2>${editorForm(row, s.online,[...new Map(s.rows.flatMap(r=>(r.image_paths||[]).map((path,i)=>[path,{path,title:r.title+" · image "+(i+1)}]))).values()])}`;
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
  if (tab === "review" || tab === "reports")
    content = `<h2>${tab==="reports"?"Reports & suggestions":"Submission review"}</h2><p>${tab==="reports"?"Review reports, copyright concerns and opportunity suggestions. For copyright concerns, review the evidence and unpublish disputed material when appropriate.":"Practice applications and contact messages appear here after submission."}</p>${
      s.submissions
        .filter(v=>tab!=="reports"||v.kind==="Contact message"&&/^(Report:|Opportunity suggestion|Copyright concern:)/i.test(v.title))
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(
          (v) =>
            `<article class="adminrow"><div><small>${esc(v.kind)} · ${esc(v.status)}</small><h3>${esc(v.title)}</h3><p>${esc(v.name)} · ${esc(v.message)}</p></div><form data-review="${esc(v.id)}"><label>Review status<select name="status">${["Pending", "Reviewed", "Returned"].map((k) => option(k, k, v.status)).join("")}</select></label><button>Update review</button></form></article>`,
        )
        .join("") || "<p>No submissions to review yet.</p>"
    }`;
  if (tab === "users")
    content = `<h2>Demo user management</h2><p>The built-in editor stays available for the classroom walkthrough.</p>${[...s.users.values()].map((p) => `<article class="adminrow"><div><h3>${esc(p.name)}</h3><small>${esc(p.is_admin?"administrator":p.role)} · ${p.active ? "Active" : "Inactive"}</small></div>${p.id === "editor" || p.id === s.session || (s.online&&(!s.users.get(s.session)?.is_admin||p.is_admin)) ? (s.online?"<small>Administrator-managed account</small>":"<small>Current or built-in editor</small>") : `<form data-user="${esc(p.id)}"><label>Demo role<select name="role">${["student", "editor"].map((t) => option(t, t, p.role)).join("")}</select></label><label>Status<select name="active">${option("yes", "Active", p.active ? "yes" : "no")}${option("no", "Inactive", p.active ? "yes" : "no")}</select></label><button>Update persona</button></form>`}</article>`).join("")}`;
  if (tab === "settings") content=settingsEditor(s);
  if (tab === "backup" && s.online) content=backupPage();
  if (tab === "media" && s.online) content+=mediaAuditPage(s);
  return `<section class="wrap page">${sectionTitle("Browser-local CMS", "Editorial desk.")}<p>Demo editor · Changes affect this browser only.</p><div class="cms-workspace"><nav class="tabs cms-sidebar" aria-label="CMS sections">${tabs.filter(([id])=>s.online||!["trash","history","publishing","approvals","reports","backup"].includes(id)).map(([id, label]) => `<a ${id === tab ? 'aria-current="page"' : ""} href="cms.html?tab=${id}">${label}</a>`).join("")}</nav><div class="admincontent">${content}</div></div></section>`;
}
