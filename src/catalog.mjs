export const categories = [
  [
    "scholarships",
    "Scholarships",
    "Scholarship",
    "Fund your studies and fieldwork.",
  ],
  [
    "internships",
    "Internships",
    "Internship",
    "Find a first placement in your field.",
  ],
  [
    "competitions",
    "Hackathons & competitions",
    "Hackathon & competition",
    "Build, write or design with a team.",
  ],
  [
    "events",
    "Events & webinars",
    "Event & webinar",
    "Join a workshop or a campus conversation.",
  ],
  [
    "courses",
    "Free courses & certifications",
    "Free course",
    "Pick up a skill at your own pace.",
  ],
];
export const media = {
  mangrove: "Aerial view of Philippine mangroves surrounded by water",
  swatches: "Color swatches spread across a design desk",
  circuits: "Hands connecting components on a breadboard",
  campus: "Two students studying on outdoor campus steps",
  studio: "Students collaborating around a library table",
  workshop: "A group reviewing work together in a library",
  terrace: "Two classmates talking in an outdoor campus walkway",
  notebook: "Student writing notes outdoors",
  corridor: "Two students talking on campus",
};
export const fields = [
  "id",
  "title",
  "category",
  "organization",
  "summary",
  "audience",
  "benefits",
  "location",
  "deadline",
  "details",
  "format",
  "image",
  "status",
];
export function validate(rows) {
  if (!Array.isArray(rows)) throw new Error("Expected an array of listings");
  const ids = new Set();
  for (const r of rows) {
    if (!r || fields.some((k) => typeof r[k] !== "string" || !r[k].trim()))
      throw new Error("Incomplete listing");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.id) || ids.has(r.id))
      throw new Error("Invalid or duplicate listing ID");
    if (
      !categories.some((c) => c[2] === r.category) ||
      !Object.hasOwn(media, r.image) ||
      !validImagePaths(r.image_paths) ||
      (r.image_alt !== undefined && (typeof r.image_alt !== "string" || r.image_alt.length > 160)) ||
      !["draft", "published"].includes(r.status)
    )
      throw new Error("Unknown listing type");
    if (
      !Array.isArray(r.tags) ||
      r.tags.some((t) => typeof t !== "string") ||
      !/^\d{4}-\d{2}-\d{2}$/.test(r.deadline) ||
      !Number.isFinite(Date.parse(r.deadline + "T00:00:00Z")) ||
      new Date(r.deadline + "T00:00:00Z").toISOString().slice(0, 10) !==
        r.deadline
    )
      throw new Error("Invalid listing metadata");
    ids.add(r.id);
  }
}
export const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const prettyDate = (value) =>
  new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value + "T00:00:00Z"));
export const closed = (date) =>
  new Date().toISOString() > date + "T15:59:59.999Z";
export const url = (id) =>
  id.startsWith("local-")
    ? "opportunity.html?id=" + encodeURIComponent(id)
    : "listing-" + encodeURIComponent(id) + ".html";
export const photo = (key, alt = media[key], eager = false) =>
  `<img src="media/${Object.hasOwn(media, key) ? key : "campus"}.webp" alt="${esc(alt)}" loading="${eager ? "eager" : "lazy"}" decoding="async">`;
export const btn = (href, label) =>
  `<a class="button" href="${esc(href)}">${esc(label)} <span class="arrow" aria-hidden="true"></span></a>`;
export const option = (v, label = v, current = "") =>
  `<option value="${esc(v)}" ${v === current ? "selected" : ""}>${esc(label)}</option>`;
export const bookmark =
  '<svg viewBox="0 0 20 24" width="15" height="18" aria-hidden="true"><path d="M3 2h14v19l-7-5-7 5z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
export const brand =
  '<a class="brand" href="index.html" aria-label="AppliKado home"><img class="brand-logo brand-logo--primary" src="media/brand-primary.webp" width="1126" height="233" alt="" decoding="async"><img class="brand-logo brand-logo--dark" src="media/brand-dark.webp" width="703" height="204" alt="" decoding="async"><img class="brand-logo brand-logo--mono" src="media/brand-monochrome.webp" width="579" height="126" alt="" decoding="async"></a>';
export const defaults = {
  edition: "Philippines edition",
  hero_eyebrow: "Built for Filipino students", hero_title_first: "Find your", hero_prefix: "next", hero_title_second: "opportunity.", hero_image: "campus",
  category_heading: "What are you looking for?", featured_heading: "Explore featured opportunities.", steps_heading: "From discovery to application.",
  cta_heading: "Take the first step.", cta_description: "Explore possibilities beyond the classroom.", cta_label: "Find opportunities",
  show_categories: "yes", show_featured: "yes", show_steps: "yes", show_cta: "yes",
  intro:
    "Discover scholarships, internships and hands-on experiences across the Philippines. Find your next opportunity and take the first step.",
};
export const people = [
  { id: "student", name: "Sam Rivera", role: "student", active: true },
  { id: "editor", name: "Alex Domingo", role: "editor", active: true },
];
// Decorative, locally bundled artwork. Never interpolate an arbitrary asset path.
export function emptyArt(kind="search") {
  const key=["saved","applications","notifications","search","calendar","profile"].includes(kind)?kind:"search";
  return `<img class="empty-art" src="/media/empty-${key}.webp" alt="" width="480" height="360" loading="lazy" decoding="async">`;
}
export function emptyState(
  title,
  body,
  link = "explore.html",
  action = "Explore opportunities",
  kind = "search",
) {
  return `<div class="empty illustrated-empty">${emptyArt(kind)}<div><h2>${esc(title)}</h2><p>${esc(body)}</p>${btn(link, action)}</div></div>`;
}
export const sectionTitle = (kicker, title) =>
  `<div class="page-title"><p class="eyebrow">${esc(kicker)}</p><h1>${esc(title)}</h1></div>`;

export const MEDIA_BUCKET = "ak-opportunity-media";
export const MAX_MEDIA_FILES = 4;
export const MAX_MEDIA_BYTES = 5 * 1024 * 1024;
export const imagePathPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;
export function validImagePaths(paths) {
 return paths === undefined || (Array.isArray(paths) && paths.length <= MAX_MEDIA_FILES && new Set(paths).size === paths.length && paths.every(p=>typeof p === "string" && imagePathPattern.test(p)));
}
let mediaOrigin = "";
export function configureMediaOrigin(origin) { mediaOrigin = new URL(origin).origin; }
export function uploadedPhoto(path, alt, fallback, eager=false) {
 if(!mediaOrigin || !imagePathPattern.test(path)) return photo(fallback,alt,eager);
 const src=mediaOrigin+"/storage/v1/object/public/"+MEDIA_BUCKET+"/"+path;
 return `<img src="${esc(src)}" alt="${esc(alt)}" data-photo-fallback="media/${Object.hasOwn(media,fallback)?fallback:"campus"}.webp" loading="${eager?"eager":"lazy"}" decoding="async">`;
}
export function listingPhoto(r, alt="", eager=false) {
 return r.image_paths?.length ? uploadedPhoto(r.image_paths[0],alt,r.image,eager) : photo(r.image,alt,eager);
}
export function listingAlt(r, descriptions=media) { return r.image_paths?.length ? (r.image_alt || "Cover image for "+r.title) : (descriptions[r.image] || media[r.image]); }
export function listingGallery(r) {
 const rest=(r.image_paths||[]).slice(1);
 return rest.length ? `<section class="listing-gallery" aria-label="More opportunity images"><div>${rest.map((path,i)=>`<button class="image-zoom" type="button" aria-label="Enlarge image ${i+1}">${uploadedPhoto(path,r.title+" — additional image "+(i+1),r.image)}</button>`).join("")}</div></section>` : "";
}

export const publicListing=(r,now=Date.now())=>r.status==="published"&&!r.trashed_at&&(!r.publish_at||Date.parse(r.publish_at)<=now);
export function officialUrl(value){try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}}
