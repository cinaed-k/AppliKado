import {homeSettings} from "./cms-tools.mjs";
import {
  categories, publicListing, officialUrl, sourceStatus, sourceReviewLabel, resourceLinks, campusCredit, listingCampus, heroPhoto, heroCredit, listingRightsCredit,
  photo, listingPhoto, listingAlt, listingGallery,
  brand,
  bookmark,
  btn,
  esc,
  option,
  prettyDate,
  closed,
  url,
  sectionTitle,
  emptyState,
} from "./catalog.mjs";
import {formattedText} from "./enhancements.mjs";
import { matchesListing } from "./filter.mjs";
export const searchTrigger = `<button type="button" class="global-search-trigger" data-global-search aria-label="Search AppliKado" title="Search AppliKado (Ctrl or Command + K)"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg></button>`;
export const themeToggle = `<button class="theme-toggle" type="button" data-theme aria-label="Switch to dark mode" title="Switch to dark mode"><svg class="theme-moon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z"/></svg><svg class="theme-sun" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg></button>`;
export function homeAccountAction(s){return s.session?`<a href="${s.online?'/dashboard':'/saved'}">${s.online?'My dashboard':'My saved opportunities'}</a>`:s.authState==='pending'||s.authState==='error'?'<span class="home-account-placeholder" aria-hidden="true"></span>':'<a href="register.html">Create an account</a>';}
export function header(s) {
  const page=s.page||"", account=s.users.get(s.session), pending=s.authState==="pending", uncertain=s.authState==="error", signed=Boolean(s.session), name=account?.name||s.accountName||"Your account";
  // Navigation depends on session restoration, not the profile or bookmark query.
  // An inactive account is hidden once its authoritative profile is known.
  const showSaved=signed && account?.active!==false;
  const current=p=>page===p||(p==="deadlines"&&page==="calendar")||(p==="explore"&&(page==="opportunity"||categories.some(c=>c[0]===page)))?' aria-current="page"':'';
  const chevron='<svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 8 5 5 5-5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const links=[["index","Home"],["explore","Explore"],["deadlines","Deadlines"],["resources","Resources"],["about","About"]].map(([id,label])=>`<a href="${id}.html"${current(id)}>${label}</a>`).join("");
  const initials=Array.from(name.trim()).slice(0,1).join("").toUpperCase()||"A";
  const saved=showSaved?`<a class="savedlink" href="saved.html"${current("saved")}>${bookmark}<span>Saved</span></a>`:"";
  const savedMenu=showSaved?'<a href="saved.html"'+current("saved")+'>Saved opportunities</a>':"";
  const editor=account?.active&&account.role==="editor"?'<a href="cms.html"'+current("cms")+'>Editorial desk</a>':"";
  const retry=uncertain?'<button type="button" data-retry>Retry account</button>':"";
  const menu=`<details class="profile-menu"><summary aria-label="Account menu"><span class="nav-avatar">${s.avatarUrl?`<img src="${esc(s.avatarUrl)}" alt="">`:esc(initials)}</span><span class="nav-person"><strong>${esc(name)}</strong><small>${account?.role==="editor"?"Editor":account?.active?"Student account":"Account"}</small></span>${chevron}</summary><div class="nav-dropdown profile-dropdown"><div class="profile-heading"><strong>${esc(name)}</strong><small>${account?.role==="editor"?"Editorial account":"Your AppliKado account"}</small></div>${s.online?`<a href="dashboard.html"${current("dashboard")}>Dashboard</a>`:""}<a href="profile.html"${current("profile")}>My profile</a>${s.online?`<a href="applications.html"${current("applications")}>My applications</a>`:""}${savedMenu}${s.online?'<a href="/match">AppliMatch</a><a href="/notifications">Notifications</a>':""}${editor}${retry}<button type="button" data-logout>Sign out</button></div></details>`;
  const guest='<a class="signin" href="login.html"'+current("login")+'>Sign in</a><a class="nav-join" href="register.html"'+current("register")+'>Sign up <span class="arrow" aria-hidden="true"></span></a>';
  const us=signed?saved+menu:pending?'<div class="nav-auth-loading" role="status" aria-label="Checking account"><span></span><i></i></div>':uncertain?'<button type="button" class="nav-retry" data-retry>Retry account</button>':guest;
  const mobile=signed?`${s.online?`<a href="dashboard.html"${current("dashboard")}>Dashboard</a>`:""}<a href="profile.html"${current("profile")}>${esc(name)} · My profile</a>${s.online?`<a href="applications.html"${current("applications")}>My applications</a>`:""}${savedMenu}${s.online?'<a href="/match">AppliMatch</a><a href="/notifications">Notifications</a>':""}${editor}${retry}<button type="button" data-logout>Sign out</button>`:pending?'<span class="nav-mobile-pending">Checking account…</span>':uncertain?'<button data-retry>Retry account</button>':guest;
  return `<div class="bar wrap">${brand}<nav aria-label="Primary">${links}</nav><div class="nav-utilities">${searchTrigger}${themeToggle}<div class="account" aria-busy="${pending&&!signed}">${us}</div>${showSaved?`<a class="mobile-saved" href="saved.html" aria-label="Saved opportunities"${current("saved")}>${bookmark}</a>`:""}<details class="mobilemenu"><summary aria-label="Open navigation"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></summary><div class="nav-dropdown"><button class="mobile-search-trigger" type="button" data-global-search>Search AppliKado</button>${links}<div class="mobile-account">${mobile}</div></div></details></div></div>`;
}
export const footer = `<div class="wrap foot"><div>${brand}<p>Built by QCU computer science students.<br>Made for students like us.</p></div><div><h2>Discover</h2><a href="explore.html">All opportunities</a><a href="deadlines.html">Upcoming deadlines</a><a href="resources.html">Student resources</a><a href="/toolkit">Application toolkit</a><a href="/calendar">Calendar</a><a href="/organizations">Organizations</a></div><div><h2>AppliKado</h2><a href="about.html">About us</a><a href="faq.html">FAQs</a><a href="contact.html">Contact</a><a href="/contact?suggest=1">Suggest an opportunity</a><a href="cms.html">Editorial desk</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/credits">Copyright & media credits</a></div></div><div class="wrap colophon">Academic demonstration · QCU · BS Computer Science · SBCS1A. Independent student project; no organizer endorsement or affiliation implied. Find original announcements through source links.</div>`;
const saveButton = (r, s) =>
  `<button class="save" data-save="${esc(r.id)}" aria-pressed="${(Boolean(s.session) && s.saved.includes(r.id))}" aria-label="${(Boolean(s.session) && s.saved.includes(r.id)) ? "Unsave" : "Save"} ${esc(r.title)}">${bookmark}</button>`;
function feature(r, s) {
  return `<article class="feature"><a href="${url(r.id)}" tabindex="-1" aria-hidden="true">${listingPhoto(r, "")}</a><div class="feature-info"><div class="label">${esc(r.category)}</div><h3><a class="listing-link" href="${url(r.id)}">${esc(r.title)}</a></h3><p>${esc(r.location)} · ${esc(r.format)}</p><small class="listing-source-status">${esc(sourceReviewLabel(r))}</small></div></article>`;
}
export const loadingResults = (label = "Loading opportunities…") => `<div class="results-loading" role="status"><p>${esc(label)}</p>${[1,2,3].map(()=>'<div class="skeleton-row"><span></span><div><i></i><i></i><i></i></div></div>').join("")}</div>`;
export function homeFeatured(s) {
  const rows = s.rows.filter(r => publicListing(r));
  const open = rows.filter(r => !closed(r.deadline)).sort((a,b)=>Number(Boolean(b.source_checked_at&&officialUrl(b.source_url)))-Number(Boolean(a.source_checked_at&&officialUrl(a.source_url)))||a.deadline.localeCompare(b.deadline));
  const chosen=[], seen=new Set();
  for(const r of open){if(!seen.has(r.category)&&chosen.length<3){chosen.push(r);seen.add(r.category);}}
  for(const r of open){if(chosen.length<3&&!chosen.includes(r))chosen.push(r);}
  return chosen.map(r=>feature(r,s)).join("") || '<p class="empty">No currently open featured listings. <a href="/resources">Browse official programs and resources.</a></p>';
}
export function home(s) {
  const v=homeSettings(s.settings);
  const categoryPhotos = ["campus", "studio", "circuits", "workshop", "notebook"];
  return `<section class="landing-hero"><div class="wrap hero"><div class="herocopy"><p class="eyebrow"><span class="dot"></span> <span data-home-copy="hero_eyebrow">${esc(v.hero_eyebrow)}</span></p><h1><span data-home-copy="hero_title_first">${esc(v.hero_title_first)}</span><br><span data-home-copy="hero_prefix">${esc(v.hero_prefix)}</span> <em data-home-copy="hero_title_second">${esc(v.hero_title_second)}</em></h1><p class="lead" id="hero-intro" data-home-copy="intro">${esc(v.intro)}</p><form class="hero-search" action="explore.html" method="get"><label class="sr-only" for="hero-query">Search opportunities</label><input id="hero-query" name="query" type="search" maxlength="120" placeholder="Try internships, design, scholarships…"><button class="button">Search <span class="arrow" aria-hidden="true"></span></button></form><div class="hero-actions"><a class="textlink" href="explore.html">Browse all opportunities <span class="arrow" aria-hidden="true"></span></a><span id="home-account-action">${homeAccountAction(s)}</span></div><p class="hero-note">Free to explore · No account needed to browse</p></div><figure class="herofigure"><div class="photomat" data-home-image data-hero-choice="${esc(v.hero_image)}">${heroPhoto(v.hero_image,s.media[v.hero_image],true)}</div><div data-home-credit>${heroCredit(v.hero_image)}</div></figure></div></section>
  <section class="wrap section category-section" data-home-section="show_categories"${v.show_categories==='no'?' hidden':''}><div class="sectionhead"><div><p class="eyebrow">Explore your options</p><h2 data-home-copy="category_heading">${esc(v.category_heading)}</h2></div></div><div class="category-grid">${categories.map(([id,name,,desc],i)=>`<a class="category-tile" href="${id}.html"><div class="category-photo">${photo(categoryPhotos[i], "")}</div><div class="category-copy"><h3>${esc(name)}</h3><p>${esc(desc)}</p><span class="tile-arrow arrow" aria-hidden="true"></span></div></a>`).join("")}</div></section>
  <section class="featured-section" data-home-section="show_featured"${v.show_featured==='no'?' hidden':''}><div class="wrap section"><div class="sectionhead"><div><p class="eyebrow">From the directory</p><h2 data-home-copy="featured_heading">${esc(v.featured_heading)}</h2></div><a href="explore.html" class="textlink">View all opportunities <span class="arrow" aria-hidden="true"></span></a></div><div class="features" id="home-featured">${s.loading?loadingResults():homeFeatured(s)}</div></div></section>
  <section class="wrap section" data-home-section="show_steps"${v.show_steps==='no'?' hidden':''}><div class="sectionhead"><div><p class="eyebrow">Start somewhere</p><h2 data-home-copy="steps_heading">${esc(v.steps_heading)}</h2></div></div><div class="steps-grid">${[["01","Explore","Find a program that fits your interests, goals and schedule."],["02","Save","Create a free account to keep your shortlist in one place."],["03","Apply","Review requirements and apply on the organizer’s official website."]].map(([n,t,d])=>`<article><span>${n}</span><h3>${t}</h3><p>${d}</p></article>`).join("")}</div></section><section class="wrap section final-cta" data-home-section="show_cta"${v.show_cta==='no'?' hidden':''}><div><p class="eyebrow">Your future starts here</p><h2 data-home-copy="cta_heading">${esc(v.cta_heading)}</h2><p data-home-copy="cta_description">${esc(v.cta_description)}</p></div><a class="button" href="explore.html"><span data-home-copy="cta_label">${esc(v.cta_label)}</span><span class="arrow" aria-hidden="true"></span></a></section>`;
}
export function guestGate(title="Your saved opportunities", description="Sign in or create an account to keep your opportunities in one place.") {
  return `<section class="wrap page"><div class="gate-card"><div class="gate-icon">${bookmark}</div><h1>${esc(title)}</h1><p>${esc(description)}</p><div class="actions">${btn("login.html","Sign in")}<a class="secondary-button" href="register.html">Create an account</a></div><a class="textlink" href="explore.html">Continue browsing <span class="arrow" aria-hidden="true"></span></a></div></section>`;
}
export function directoryRows(page,s) {
 const cat=categories.find(c=>c[0]===page);
 return s.rows.filter(r=>publicListing(r)&&(!cat||r.category===cat[2])&&(page!=="saved"||(Boolean(s.session)&&s.saved.includes(r.id))));
}
export function results(rows, s) {
  return rows
    .map(
      (r) =>
        `<article class="listing" data-id="${esc(r.id)}"><div class="listthumb">${listingPhoto(r, "")}</div><div><p class="label">${esc(r.category)} · ${esc(r.organization)}</p><h2><a class="listing-link" href="${url(r.id)}">${esc(r.title)}</a></h2><p>${esc(r.summary)}</p><small>${esc(r.location)} · ${esc(r.format)}</small><small class="listing-source-status">${esc(sourceReviewLabel(r))}</small></div><div class="end"><small>${closed(r.deadline) ? "Closed" : "Deadline"}<br><strong>${prettyDate(r.deadline)}</strong></small>${saveButton(r, s)}</div></article>`,
    )
    .join("");
}
export function filtered(rows, f) {
  return rows
    .filter(
      (r) =>
        matchesListing(r, f.query || "", f.category || "") &&
        (!f.location || r.location === f.location),
    )
    .sort((a, b) =>
      f.sort === "title"
        ? a.title.localeCompare(b.title)
        : f.sort === "latest"
          ? b.deadline.localeCompare(a.deadline)
          : a.deadline.localeCompare(b.deadline),
    );
}
export function directory(page, s, f = {}) {
  const cat = categories.find((c) => c[0] === page);
  const saved = page === "saved";
  if(saved && !s.session && !s.loading) return guestGate();
  const rows = directoryRows(page,s);
  const shown = filtered(rows, f);
  const title =
    cat?.[1] || (saved ? "Saved opportunities" : "Explore opportunities");
  return `<section class="wrap page directory-page">${sectionTitle("Student opportunities", title)}<p class="description">${cat?.[3] || (saved ? "Your personal shortlist, all in one place." : "Find programs by interest, location or field. Review the official source and current eligibility before applying.")}</p>
 <nav class="directory-tabs" aria-label="Opportunity categories"><a href="explore.html" ${page==="explore"?'aria-current="page"':''}>All opportunities</a>${categories.map(([slug,name])=>`<a href="${slug}.html" ${page===slug?'aria-current="page"':''}>${esc(name)}</a>`).join("")}</nav><form id="filters" class="filters"><label>Search<input name="query" list="search-suggestions" type="search" maxlength="120" placeholder="Subject, skill or organization" value="${esc(f.query)}"></label><datalist id="search-suggestions"></datalist><details class="filter-options" open><summary>Filter and sort</summary><div><label>Category<select aria-label="Category" name="category" ${cat?"disabled":""}>${option("", "All categories")}${categories.map((c) => option(c[2], c[1], cat?.[2]||f.category)).join("")}</select></label><label>Location<select aria-label="Location" name="location">${option("", "All locations")}${[
   ...new Set(rows.map((r) => r.location)),
 ]
   .sort()
   .map((v) => option(v, v, f.location))
   .join(
     "",
   )}</select></label><label>Sort<select aria-label="Sort" name="sort">${option("soon", "Deadline first", f.sort)}${option("latest", "Latest deadline", f.sort)}${option("title", "Title A–Z", f.sort)}</select></label><button type="button" data-clear>Clear</button></div></details></form>
 <div id="output" aria-busy="${Boolean(s.loading)}">${s.loading?loadingResults():resultBody(shown, s, saved)}</div><div id="directory-resource-links">${!saved&&cat?resourceLinks(page):!saved?`<p class="source-directory-note">Looking for ongoing programs or courses without a published deadline? <a href="/resources#official-resources">Browse official resources</a>.</p>`:""}</div></section>`;
}
export function resultBody(rows, s, saved) {
  return `<p class="counter" role="status">${rows.length} ${rows.length === 1 ? "opportunity" : "opportunities"}</p>${rows.length ? results(rows, s) : emptyState(saved ? "Your shortlist is empty here." : "No matches here.", saved ? "Save opportunities you like, or clear your filters to see your shortlist." : "Try a different keyword or clear your filters to explore more opportunities.", "explore.html", "Explore opportunities", saved ? "saved" : "search")}`;
}
export function detail(id, s) {
  const r = s.rows.find((r) => r.id === id && publicListing(r));
  if (!r)
    return `<section class="wrap page">${emptyState("Listing unavailable", "This link may refer to a draft, a removed listing or an invalid address.")}</section>`;
  return `<section class="wrap page"><a class="back" href="explore.html"><span class="arrow arrow--back" aria-hidden="true"></span> Explore opportunities</a><div class="detailgrid"><div>${sectionTitle(r.category, r.title)}<p class="org"><a href="/organizations?name=${encodeURIComponent(r.organization)}">${esc(r.organization)}</a> · ${esc(r.location)}</p><p class="lead">${formattedText(r.summary)}</p><div class="actions">${officialUrl(r.source_url)?`<a class="button" href="${esc(officialUrl(r.source_url))}" target="_blank" rel="noopener noreferrer">${closed(r.deadline)?"View official notice":"Visit official source"} <span class="arrow arrow--external" aria-hidden="true"></span></a>`:""}<button class="${officialUrl(r.source_url)?"secondary-button":"button"}" data-apply="${esc(id)}" ${closed(r.deadline)||s.applications?.includes(id) ? "disabled" : ""}>${s.applications?.includes(id)?"Practice submitted":closed(r.deadline) ? "Deadline passed" : "Practice application"} <span class="arrow" aria-hidden="true"></span></button>${saveButton(r, s)}${s.online?`<button data-share="${esc(id)}">Share</button><button data-report="${esc(id)}">Report</button>`:""}</div><p class="note">${esc(sourceStatus(r))}${r.source_checked_at&&officialUrl(r.source_url)?` · Last review: ${esc(new Date(r.source_checked_at).toLocaleDateString("en-PH",{timeZone:"Asia/Manila",year:"numeric",month:"short",day:"numeric"}))}`:""}. Verify dates, eligibility and available slots with the organizer. Practice applications ${s.online?"go only to the AppliKado editorial team":"stay in this browser"}; they do not reach the organizer.</p></div><div class="detailphoto">${s.online?'<button class="image-zoom" type="button" aria-label="Enlarge cover photo">':""}${listingPhoto(r, listingAlt(r,s.media), true)}${s.online?"</button>":""}</div></div>${listingCampus(r)?campusCredit(listingCampus(r)):!r.image_paths?.length?'<p class="photo-credit">Illustrative photograph. For official posters or program media, visit the source announcement.</p>':""}${listingGallery(r)}${listingRightsCredit(r)}${s.online?`<div class="listing-tools"><button data-calendar-export="${esc(r.id)}">Add to calendar</button><a href="/toolkit?id=${encodeURIComponent(r.id)}">Application checklist</a>${officialUrl(r.source_url)?`<a href="${esc(officialUrl(r.source_url))}" target="_blank" rel="noopener noreferrer">Organizer source <span class="arrow arrow--external" aria-hidden="true"></span></a><small>${r.source_checked_at?"Source checked by an editor; confirm details independently.":"Source not yet checked."}</small>`:""}</div>`:""}<dl class="facts">${[
    ["Eligibility", r.audience],
    ["Benefits", r.benefits],
    ["Application requirements", r.details],
    ["Format", r.format],
    [
      "Application deadline",
      prettyDate(r.deadline) + " · Confirm exact cutoff with the organizer",
    ],
    ["Tags", r.tags.join(", ") || "General"],
  ]
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${formattedText(v)}</dd></div>`)
    .join("")}</dl></section>`;
}
