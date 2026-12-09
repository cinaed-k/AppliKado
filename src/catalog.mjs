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
// Source photographs are an explicit allowlist; never render editor-supplied remote image URLs.
export const campusImages={
 qcu:{file:"location-qcu.jpg",url:"https://upload.wikimedia.org/wikipedia/commons/0/0e/Novaliches_Quezon_City_District_Metro_Manila_17.jpg",page:"https://commons.wikimedia.org/wiki/File:Novaliches_Quezon_City_District_Metro_Manila_17.jpg",author:"Gdfrdymldo1999",alt:"Quezon City University campus in Novaliches, April 2023"},
 benilde:{file:"location-benilde.jpg",url:"https://upload.wikimedia.org/wikipedia/commons/8/86/De_La_Salle_-_College_of_Saint_Benilde%2C_Malate%2C_Manila%2C_Nov_2026.jpg",page:"https://commons.wikimedia.org/wiki/File:De_La_Salle_-_College_of_Saint_Benilde,_Malate,_Manila,_Nov_2026.jpg",author:"Ralff Nestor Nacor",alt:"De La Salle–College of Saint Benilde campus facade in Malate, November 2026"},
 sanjuan:{file:"location-sanjuan.jpg",url:"https://upload.wikimedia.org/wikipedia/commons/3/3c/San_Juan_City_Hall,_Metro_Manila,_Oct_2026.jpg",page:"https://commons.wikimedia.org/wiki/File:San_Juan_City_Hall,_Metro_Manila,_Oct_2026.jpg",author:"Ralff Nestor Nacor",alt:"San Juan City Hall in Metro Manila, October 2026"}
};
export function campusPhoto(key,eager=false,decorative=false){
 const a=campusImages[key];if(!a)return photo("campus","",eager);
 return `<img src="/media/${esc(a.file)}" data-location="${esc(key)}" alt="${decorative?'':esc(a.alt)}" loading="${eager?'eager':'lazy'}" decoding="async" onerror="this.onerror=null;this.src='/media/campus.webp';this.alt=this.alt?'Illustrative student photograph (location image unavailable)':'';this.dataset.locationUnavailable='true';this.closest('figure')?.classList.add('location-fallback')">`;
}
export function campusCredit(key){const a=campusImages[key];return a?`<p class="photo-credit">Location photo: <a href="${esc(a.page)}" target="_blank" rel="noopener noreferrer">${esc(a.author)} / Wikimedia Commons source</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>. Original file is unmodified; CSS may crop it for display. Any adapted version must retain this or a compatible license. If the local image is unavailable, an illustrative stock photograph is shown. <a href="/credits">Media credits</a>.</p>`:'';}
export function heroPhoto(key,alt,eager=true){return key==='campus'?campusPhoto('qcu',eager):photo(key,alt,eager);}
export function heroCredit(key){return key==='campus'?campusCredit('qcu'):'';}
const benildeIds=new Set(['real-benilde-honors-2027','real-benilde-hope-2027']);
export function listingCampus(r){if(r.image_paths?.length)return ''; if(r.id==='real-san-juan-ai-2026'&&r.organization==='City Government of San Juan')return 'sanjuan';return benildeIds.has(r.id)&&r.organization==='De La Salle–College of Saint Benilde'?'benilde':'';}
export function sourceStatus(r){return officialUrl(r.source_url)?(r.source_checked_at?'Source reviewed':'Source provided · not reviewed'):'No official source provided';}
export function sourceReviewLabel(r){if(!officialUrl(r.source_url)||!r.source_checked_at)return sourceStatus(r);const checkedAt=new Date(r.source_checked_at);if(!Number.isFinite(checkedAt.getTime()))return 'Source review date unavailable';return 'Source reviewed: '+checkedAt.toLocaleDateString('en-PH',{timeZone:'Asia/Manila',year:'numeric',month:'short',day:'numeric'});}
export const sourceResources=[
 {category:'scholarships',title:'Quezon City Scholarship Program',org:'Quezon City Youth Development Office',description:'Check eligibility and application announcements for QC residents.',url:'https://quezoncity.gov.ph/program/qc-scholarship-program/',image:'campus'},
 {category:'scholarships',title:'QC Scholars’ Guide',org:'Quezon City Government',description:'Read the city’s official requirements and application steps.',url:'https://quezoncity.gov.ph/qcitizen-guides/qc-scholars-guide/',image:'notebook'},
 {category:'scholarships',title:'UniFAST student financial assistance',org:'Commission on Higher Education',description:'Explore government-supported tertiary education aid; ask your school about current eligibility and schedules.',url:'https://legacy.ched.gov.ph/unifast/',image:'studio'},
 {category:'scholarships',title:'CHED Merit Scholarship Program',org:'Commission on Higher Education',description:'Review the scholarship scheme and watch for the next published application window.',url:'https://legacy.ched.gov.ph/merit-scholarship/',image:'notebook'},
 {category:'scholarships',title:'DOST-SEI undergraduate scholarships',org:'DOST–Science Education Institute',description:'Read the 2027 cycle announcement. Its application window has closed; monitor the agency for future calls.',url:'https://region7.dost.gov.ph/dost-sei-calls-on-aspiring-scholars-to-apply-for-2027-undergraduate-scholarships/',image:'circuits'},
 {category:'internships',title:'PEMSEA career announcements',org:'PEMSEA',description:'Browse official vacancy notices and check each role’s eligibility and current deadline.',url:'https://pemsea.org/careers',image:'mangrove'},
 {category:'courses',title:'TESDA Online Program',org:'TESDA',description:'Free online skills training. Check the course catalog and enrollment instructions; certification requirements vary.',url:'https://e-tesda.gov.ph/',image:'workshop'},
 {category:'courses',title:'UP Open University MODeL',org:'UP Open University',description:'Explore free open online courses and their current enrollment periods.',url:'https://model.upou.edu.ph/',image:'studio'},
 {category:'courses',title:'HP LIFE training through TESDA',org:'TESDA / UNESCO-UNEVOC / HP Foundation',description:'Learn about the available digital, entrepreneurship and AI training through the TESDA partnership.',url:'https://www.tesda.gov.ph/Media/NewsDetail/20472',image:'circuits'},
 {category:'events',title:'CineMilenia launch and orientation',org:'DOST-STII and Business Unusual Media Solutions',description:'December 11, 2026 launch at NCCA; check the announcement for RSVP and online orientation. Registration cutoff is not stated.',url:'https://pia.gov.ph/press-release/dost-stii-invites-students-to-join-and-attend-the-launch-of-cinemilenia-a-film-festival-on-ai-truth-and-identity/',image:'swatches'},
 {category:'competitions',title:'PhilSA student space challenges',org:'Philippine Space Agency',description:'Follow official announcements for future space and robotics competition cycles; previous calls may already be closed.',url:'https://philsa.gov.ph/news/7th-kibo-robot-programming-challenge/',image:'circuits'}
];
export function resourceLinks(category=''){
 const rows=sourceResources.filter(r=>!category||r.category===category);
 if(!rows.length)return '';
 return `<section id="official-resources" class="source-resources" aria-label="Official opportunity resources"><div class="sectionhead"><div><p class="eyebrow">Direct from the source</p><h2>Official programs & resources</h2><p>Reviewed December 8, 2026. Check current enrollment, availability and application dates on the provider’s website. These links are not dated listings.</p></div></div><div class="source-resource-grid">${rows.map(r=>`<article class="source-resource"><div class="source-resource-photo">${photo(r.image,'')}</div><div><small>${esc(r.org)}</small><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p><a class="textlink" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">Visit official source <span class="arrow arrow--external" aria-hidden="true"></span></a></div></article>`).join('')}</div></section>`;
}
export function listingPhoto(r, alt="", eager=false) {
 return r.image_paths?.length ? uploadedPhoto(r.image_paths[0],alt,r.image,eager) : listingCampus(r) ? campusPhoto(listingCampus(r),eager,!alt) : photo(r.image,alt,eager);
}
export function listingAlt(r, descriptions=media) { return r.image_paths?.length ? (r.image_alt || "Cover image for "+r.title) : listingCampus(r) ? campusImages[listingCampus(r)].alt : (descriptions[r.image] || media[r.image]); }
export function listingGallery(r) {
 const rest=(r.image_paths||[]).slice(1);
 return rest.length ? `<section class="listing-gallery" aria-label="More opportunity images"><div>${rest.map((path,i)=>`<button class="image-zoom" type="button" aria-label="Enlarge image ${i+1}">${uploadedPhoto(path,r.title+" — additional image "+(i+1),r.image)}</button>`).join("")}</div></section>` : "";
}

export const publicListing=(r,now=Date.now())=>r.status==="published"&&!r.trashed_at&&(!r.publish_at||Date.parse(r.publish_at)<=now);
export function officialUrl(value){try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}}

// Phase 19.1: attribution and editor rights records. No private contact details here.
export const stockCredits=[['campus','Zen Chung','5538614'],['corridor','Zen Chung','5538600'],['notebook','Zen Chung','5538327'],['terrace','Zen Chung','5538589'],['studio','Kampus Production','5940844'],['workshop','Kampus Production','5940827'],['mangrove','Teofilo Narvaez','13710992'],['swatches','Noemí Jiménez','37663439'],['circuits','Chengxin Zhao','15470540']];
export function creditsPage(){return `<section class="wrap page prose credits-page"><p class="eyebrow">Transparency</p><h1>Copyright & media credits</h1><p>AppliKado is an independent QCU student academic project. No endorsement, sponsorship or affiliation with listed organizations is implied. Organization names identify the source of an opportunity. Apply through the official organizer.</p><h2>Location photography</h2><p>The three bundled location photos are original CC BY-SA 4.0 files. Each credit links to its source and creator. The JPEGs are unchanged; CSS may crop them in some layouts. Any adapted versions must be shared under the same or a compatible license.</p>${Object.keys(campusImages).map(k=>`<div class="credit-row"><figure>${campusPhoto(k)}<figcaption>${esc(campusImages[k].alt)}</figcaption></figure>${campusCredit(k)}</div>`).join('')}<h2>Illustrative stock photography</h2><p>Bundled photographs are illustrative, not actual applicants or endorsements. They are resized to WebP and may be cropped. <a href="https://www.pexels.com/license/">Pexels License</a>.</p><ul>${stockCredits.map(([key,author,id])=>`<li>${esc(key)} — ${esc(author)} · <a href="https://www.pexels.com/photo/${id}/">Original photograph</a></li>`).join('')}</ul><h2>Original project assets</h2><p>AppliKado branding and generated empty-state illustrations are project assets. DM Sans and Barlow Condensed are distributed under their bundled SIL Open Font Licenses. Third-party names and marks belong to their respective owners.</p><h2>Copyright concerns and removal requests</h2><p>If you own rights to material on this website or are authorized to act for the owner, send the affected AppliKado URL, original work or source URL, your relationship to the rights holder, an explanation and the action requested. Do not send confidential documents through public channels. The editorial team will review the request, may temporarily unpublish the material, and will communicate through an agreed contact channel. This is not a guarantee of legal clearance.</p><div class="actions"><a class="button" href="/contact?copyright=1">Report a copyright concern <span class="arrow" aria-hidden="true"></span></a><a class="secondary-button" href="https://github.com/cinaed-k/AppliKado">Project repository</a></div><p class="note">The report form requires sign-in. If you cannot sign in, contact the project maintainers through the repository or the QCU project team. Do not post private details publicly.</p></section>`;}
export const rightsLicenses=['Own work','CC BY 4.0','CC BY-SA 4.0','CC0 / public domain','Pexels License','Explicit permission','Other verified license'];
export function mediaRightsForSave(paths,existing,input={},changed=false){
 const result={};if(!paths.length)return result;
 if(!changed){for(const path of paths)if(Object.hasOwn(existing||{},path))result[path]=existing[path];return result;}
 const author=String(input.rights_author||'').trim(),source=officialUrl(input.rights_source),license=String(input.rights_license||'');
 if(input.rights_confirm!=='yes'||!author||author.length>160||!source||source.length>1000||!rightsLicenses.includes(license))throw Error('Before uploading or reusing images, provide the creator, HTTPS source, license and confirm your reuse rights.');
 for(const path of paths)result[path]={author,source,license,confirmed:true};return result;
}
export function imageRightsFields(r){return `<fieldset class="image-rights"><legend>Copyright & image credits</legend><p>Required when uploading or reusing images. To record missing credits for an existing gallery, fill in the fields and check the confirmation before saving. All images in one batch must share the same creator, source and license. For mixed sources, use a single image rather than entering inaccurate shared credits. Use a public source URL, not a private document.</p>${r.image_paths?.length?`<p>${r.image_paths.every(p=>r.image_rights?.[p]?.confirmed)?'Existing image credits recorded.':'Existing images need manual rights review; their records are not deleted.'}</p>`:''}<label>Creator / rights holder<input name="rights_author" maxlength="160" placeholder="Photographer or organization"></label><label>Original source URL<input name="rights_source" type="url" maxlength="1000" placeholder="https://..."></label><label>License or permission<select name="rights_license"><option value="">Select license</option>${rightsLicenses.map(l=>option(l,l)).join('')}</select></label><label class="media-remove"><input type="checkbox" name="rights_confirm" value="yes"> I have verified permission to publish and modify these images and will comply with attribution and license conditions.</label><a href="/credits">Read our media policy</a></fieldset>`;}
export function listingRightsCredit(r){const paths=r.image_paths||[];if(!paths.length)return '';return `<section class="photo-credit" aria-label="Uploaded image credits">${paths.map((p,i)=>{const c=r.image_rights?.[p];const source=officialUrl(c?.source);return c?.confirmed&&source?`<p>Image ${i+1}: ${esc(c.author)} · ${esc(c.license)} · <a href="${esc(source)}" target="_blank" rel="noopener noreferrer">Original source</a>. Resized to WebP; display may be cropped.${c.license==='CC BY-SA 4.0'||c.license==='CC BY 4.0'?` <a href="https://creativecommons.org/licenses/${c.license==='CC BY-SA 4.0'?'by-sa':'by'}/4.0/">License</a>`:''}</p>`:`<p>Image ${i+1}: attribution pending editorial review.</p>`;}).join('')}<a href="/credits">Copyright & media credits</a></section>`;}
