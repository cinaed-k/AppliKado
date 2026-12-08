import {settingsRows,homepagePreview} from "./cms-tools.mjs";
import {installGlobalSearch,showFeedback} from "./polish.mjs";
import {calendar,organizationPage,policyPage} from "./enhancements.mjs";
import {previewMedia,installImageFallback} from "./uploads.mjs";
import { categories, esc, validate, closed, btn } from "./catalog.mjs";
import {
  header,
  home,
  directory,
  detail,
  filtered,
  resultBody,
  guestGate,
} from "./public.mjs";
import { snapshot, persist, isLocalKey } from "./store.mjs";
import { validateForm } from "./validation.mjs";
import { info, field, area } from "./info.mjs";
import { cms, editor } from "./admin.mjs";
import { dismissHeaderDisclosures, focusElement, wrapModalTab } from "./keyboard.mjs";
const $ = (selector) => document.querySelector(selector);
import {parseRoute,routeTitle,rewriteLinks,sameRoute} from "./router.mjs";
let route=parseRoute(location.href,location.href)||parseRoute("/not-found",location.href),page=route.page,params=route.params,cat=categories.find(c=>c[0]===page);
document.body.dataset.page=page;document.body.dataset.id=route.id;
const filters = Object.fromEntries(
  ["query", "category", "location", "sort"].map((k) => [
    k,
    params.get(k) || "",
  ]),
);
let seed = [],
  s,
  timer,
  editingVersion = "";
const dialog = /** @type {HTMLDialogElement} */ ($("#dialog"));
function read() {
  try {
    return snapshot(seed, localStorage);
  } catch {
    return snapshot(seed, null);
  }
}
function toast(message) {
  const el = $("#toast");
  showFeedback(el,message);
  clearTimeout(timer);
  timer = setTimeout(() => (el.textContent = ""), 3300);
}
function warn(message) {
  $("#warning").textContent = message;
}
function activeRows() {
  return s.rows.filter(
    (r) =>
      r.status === "published" &&
      (!cat || cat[2] === r.category) &&
      (page !== "saved" || s.saved.includes(r.id)),
  );
}
function syncTheme(){const label=document.documentElement.dataset.theme==="dark"?"Switch to light mode":"Switch to dark mode";for(const b of document.querySelectorAll("button.theme-toggle[data-theme]")){if(b instanceof HTMLButtonElement){b.setAttribute("aria-label",label);b.title=label;}}}
function render() {
  s = read();s.page=page;
  warn(s.warning);
  $("header").innerHTML = header(s);syncTheme();
  const main = $("#main");
  if (page === "index") main.innerHTML = home(s);
  else if (cat || ["explore", "saved"].includes(page)) {
    main.innerHTML = directory(page, s, filters);
    if (matchMedia("(max-width: 650px)").matches)
      if ($("#filters details")) $("#filters details").open = false;
  } else if (page === "opportunity") {
    const id = document.body.dataset.id || params.get("id");
    main.innerHTML = detail(id, s);
    const r = activeRows().find((r) => r.id === id);
    document.title = (r?.title || "Listing unavailable") + " | AppliKado";
  } else if (page === "cms") {
    main.innerHTML = cms(s, params);
    editingVersion =
      JSON.stringify(s.rows.find((r) => r.id === params.get("id"))) || "";
  } else if(page === "contact" && !s.session) main.innerHTML=guestGate("Message the editors","Sign in before sending a message.");
  else if(page==="calendar")main.innerHTML=calendar(s.rows,params.get("month"),params.get("category"));
  else if(page==="organizations")main.innerHTML=organizationPage(s.rows.filter(r=>r.status==="published"),params.get("name"));
  else if(["privacy","terms","credits"].includes(page))main.innerHTML=policyPage(page);
  else if(page==="not-found")main.innerHTML='<section class="wrap page"><h1>Page not found</h1><a href="/explore">Explore opportunities</a></section>';
  else if(["match","notifications","onboarding","forgot-password","reset-password","toolkit"].includes(page))main.innerHTML='<section class="wrap page"><h1>Online edition required</h1><p>Use the Supabase-connected website for this feature.</p></section>';
  else main.innerHTML = info(page==="profile"?"login":page, s);
  rewriteLinks(document);
}
function openDialog(title, body, descriptionId = "", focusSelector = "") {
  dialog.removeAttribute("aria-describedby");
  dialog.innerHTML = `<h2 id="dialog-title">${esc(title)}</h2>${body}<form method="dialog"><button autofocus>Cancel</button></form>`;
  const description = descriptionId ? dialog.querySelector(`#${descriptionId}`) : null;
  if (description) dialog.setAttribute("aria-describedby", descriptionId);
  rewriteLinks(dialog);
  dialog.showModal();
  const target = focusSelector ? dialog.querySelector(focusSelector) : null;
  if (target instanceof HTMLElement) focusElement(target);
}
function requireAccount(action){
  if(read().session)return true;
  openDialog("Sign in to continue",`<p id="dialog-description">${esc(action)} requires a student account.</p><div class="actions">${btn("login.html","Sign in")}<a class="secondary-button" href="register.html">Create an account</a></div>`, "dialog-description");
  return false;
}
function write(kind, id, value) {
  persist(kind, id, value);
}
function errorMessage() {
  warn(
    "Your change could not be saved. Check browser storage and field values, then try again.",
  );
}
function go(href) {
  navigate(href);
}
function navigate(href,pop=false){
 const next=parseRoute(href,document.baseURI);if(!next)return;
 const current={page,id:document.body.dataset.id||params.get("id")||"",params};
 const changed=!sameRoute(current,next);
 if(!pop&&next.href!==location.pathname+location.search+location.hash)history.pushState(null,"",next.href);
 if(!changed)return;
 page=next.page;params=next.params;cat=categories.find(c=>c[0]===page);document.body.dataset.page=page;document.body.dataset.id=next.id;
 for(const k of Object.keys(filters))filters[k]=params.get(k)||"";
 if(dialog.open)dialog.close();document.title=routeTitle(page)+" | AppliKado";render();window.scrollTo(0,0);if(changed&&!dialog.open)$("#main").focus({preventScroll:true});
}
function formSearchParams(form) {
  const search = new URLSearchParams();
  for (const [key, value] of new FormData(form)) search.append(key, String(value));
  return search;
}
function updateFilters(form) {
  const data = new FormData(form);
  for (const key of Object.keys(filters))
    filters[key] = String(data.get(key) || "");
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(filters))
    if (v && v !== "soon") search.set(k, v);
  history.replaceState(
    null,
    "",
    location.pathname + (search.size ? "?" + search : ""),
  );
  params = search;
  $("#output").innerHTML = resultBody(
    filtered(activeRows(), filters),
    s,
    page === "saved",
  );
}
const narrowScreen = matchMedia("(max-width: 650px)");
narrowScreen.addEventListener("change", (event) => {
  const panel = $("#filters details");
  if (panel) panel.open = !event.matches;
});
installImageFallback(document);
document.addEventListener("change",e=>{const target=e.target;if((target instanceof HTMLInputElement||target instanceof HTMLSelectElement)&&target.closest("#edit")&&target.name==="image")previewMedia(target);});
document.addEventListener("input", (e) => {
  const form =
    e.target instanceof HTMLElement ? e.target.closest("#filters") : null;
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) e.target.setCustomValidity("");
  if (form instanceof HTMLFormElement) updateFilters(form);
});
document.addEventListener("click", (e) => {
  if (!(e.target instanceof Element)) return;
  const a=e.target.closest("a[href]");if(a instanceof HTMLAnchorElement){const href=a.getAttribute("href")||"";if(href==="#main"){e.preventDefault();const main=$("#main");main.tabIndex=-1;main.focus();main.scrollIntoView();return;}if(e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&!a.target&&!a.hasAttribute("download")&&!href.startsWith("#")&&parseRoute(a.href,location.href)){e.preventDefault();navigate(a.href);return;}}
  const b = /** @type {HTMLButtonElement} */ (e.target.closest("button"));
  if (!b) return;
  try {
    const d = b.dataset;
    if ("clear" in d) {
      const f = $("#filters");
      for (const el of f.querySelectorAll("input,select"))
        el.value = el.name === "sort" ? "soon" : "";
      updateFilters(f);
    }
    if (d.save) {
      if(!requireAccount("Saving opportunities"))return;
      const isSaved = read().saved.includes(d.save);
      write("saved", read().session+"/"+d.save, !isSaved);
      render();
      const next = [...document.querySelectorAll("[data-save]")].find(
        (el) => el.getAttribute("data-save") === d.save,
      );
      if (next instanceof HTMLElement) next.focus();
      toast(
        isSaved
          ? "Removed from saved opportunities."
          : "Saved to your shortlist.",
      );
    }
    if ("logout" in d) {
      write("session", "", "");
      render();
      toast("Signed out of the demo.");
    }
    if (d.apply) {
      if(!requireAccount("Applying for opportunities"))return;
      const row = read().rows.find(
        (r) => r.id === d.apply && r.status === "published",
      );
      if (!row || closed(row.deadline)) {
        render();
        return;
      }
      openDialog(
        "Practice application",
        `<p id="dialog-description">${esc(row.title)} · Use fictional details. Nothing leaves this browser.</p><form class="stack" id="apply" data-id="${esc(row.id)}">${field("Demo nickname", "name", s.users.get(s.session)?.name || "")}${area("Why would you like to join?", "message")}<button class="button">Submit practice application</button></form>`,
        "dialog-description",
        "#apply textarea[name=message]",
      );
    }
    if (page === "cms" && editor(read())) {
      if (d.toggle) {
        const row = read().rows.find((r) => r.id === d.toggle);
        if (row) {
          const status = row.status === "published" ? "draft" : "published";
          write("row", row.id, { ...row, status });
          render();
          toast(
            status === "draft"
              ? "Moved to drafts."
              : "Published in this browser.",
          );
        }
      }
      if (d.delete) {
        const row = read().rows.find((r) => r.id === d.delete);
        if (row)
          openDialog(
            "Delete this listing?",
            `<p id="dialog-description">${esc(row.title)} will be removed from this browser’s directory.</p><form id="confirm-delete" data-id="${esc(row.id)}"><button>Delete listing</button></form>`,
            "dialog-description",
          );
      }
    }
  } catch {
    errorMessage();
  }
});
document.addEventListener("keydown", (event) => {
  wrapModalTab(event);
  dismissHeaderDisclosures(event);
});
document.addEventListener("submit", (e) => {
  const f = e.target;
  if (!(f instanceof HTMLFormElement) || f.method === "dialog") return;
  e.preventDefault();
  if(f.id==="calendar-filter"){navigate("/calendar?"+formSearchParams(f));return;}
  if (!validateForm(f)) return;
  const data = Object.fromEntries(
    [...new FormData(f)].map(([k, v]) => [k, String(v).trim()]),
  );
  for (const el of f.querySelectorAll("[required]"))
    if (
      (el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement) &&
      !data[el.name]
    ) {
      el.setCustomValidity("Enter a value.");
      el.reportValidity();
      el.addEventListener("input", () => el.setCustomValidity(""), {
        once: true,
      });
      return;
    }
  try {
    const current = read();
    if(f.classList.contains("hero-search")){navigate("/explore?"+formSearchParams(f));return;}
    if (f.id === "filters") {
      updateFilters(f);
      return;
    }
    if (f.id === "register") {
      const id = "persona-" + crypto.randomUUID();
      write("user", id, { id, name: data.name, role: "student", active: true });
      write("session", "", id);
      go("saved.html");
      return;
    }
    if (f.id === "login") {
      const person = current.users.get(data.persona);
      if (!person?.active) {
        render();
        return;
      }
      write("session", "", person.id);
      go(person.role === "editor" ? "cms.html" : "saved.html");
      return;
    }
    if (f.id === "apply" || f.id === "contact") {
      if(!requireAccount("Submitting this form"))return;
      const row = current.rows.find(
        (r) => r.id === f.dataset.id && r.status === "published",
      );
      if (f.id === "apply" && (!row || closed(row.deadline))) {
        dialog.close();
        render();
        warn("This listing is no longer open.");
        return;
      }
      const id = crypto.randomUUID();
      write("submission", id, {
        id,
        kind: row ? "Practice application" : "Contact message",
        title: row?.title || data.title,
        listingId: row?.id || "",
        name: data.name,
        message: data.message,
        date: new Date().toISOString(),
        status: "Pending",
      });
      if (dialog.open) dialog.close();
      f.reset();
      toast(
        row
          ? "Practice application saved for demo review."
          : "Demo message saved for review.",
      );
      return;
    }
    if (page !== "cms" || !editor(current)) return;
    if (f.id === "edit") {
      if (
        f.dataset.id &&
        JSON.stringify(current.rows.find((r) => r.id === f.dataset.id)) !==
          editingVersion
      ) {
        warn(
          "This listing changed in another tab. Copy your draft text and reload before saving.",
        );
        return;
      }
      const id = f.dataset.id || "local-" + crypto.randomUUID();
      const row = {
        ...data,
        id,
        tags: data.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        status:
          e.submitter instanceof HTMLButtonElement &&
          e.submitter.value === "published"
            ? "published"
            : "draft",
      };
      validate([row]);
      write("row", id, row);
      go("cms.html?tab=" + (row.status === "draft" ? "drafts" : "listings"));
      return;
    }
    if (f.id === "confirm-delete") {
      write("row", f.dataset.id, null);
      write("saved", current.session+"/"+f.dataset.id, false);
      dialog.close();
    } else if (f.dataset.media)
      write("media", f.dataset.media, data.description);
    else if (f.dataset.review) {
      const item = current.submissions.find((v) => v.id === f.dataset.review);
      if (item) write("submission", item.id, { ...item, status: data.status });
    } else if (f.dataset.user) {
      const person = current.users.get(f.dataset.user);
      if (person && person.id !== "editor" && person.id !== current.session)
        write("user", person.id, {
          ...person,
          role: data.role,
          active: data.active === "yes",
        });
    } else if (f.id === "settings") {
      for(const row of settingsRows(data))write(row.kind,row.id,row.value);
    } else return;
    render();
    toast("Changes saved in this browser.");
  } catch {
    errorMessage();
  }
});
window.addEventListener("storage", (e) => {
  if (isLocalKey(e.key)) {
    if (
      dialog.open ||
      document.querySelector("#edit") ||
      document.activeElement?.closest("form:not(#filters)")
    ) {
      warn(
        "Local data changed in another tab. Reload to see the latest version.",
      );
      return;
    }
    render();
  }
});
window.addEventListener("popstate",()=>navigate(location.href,true));
window.addEventListener("pageshow", (e) => {
  if (e.persisted) render();
});
try {
  const response = await fetch("opportunities.json");
  if (!response.ok) throw Error();
  seed = await response.json();
  validate(seed);
  render();
} catch {
  warn(
    "Interactive data could not load. Reload this page from a local or static web server.",
  );
}

try{document.documentElement.dataset.theme=localStorage.getItem("ak.theme")==="dark"?"dark":"light";}catch{/* Browser storage can be unavailable; keep the page usable. */}
document.addEventListener("click",e=>{if(!(e.target instanceof Element))return;const b=e.target.closest("button.theme-toggle[data-theme],.image-zoom");if(!(b instanceof HTMLElement))return;if(b.hasAttribute("data-theme")){const theme=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=theme;try{localStorage.setItem("ak.theme",theme);}catch{/* Browser storage can be unavailable; keep the page usable. */}syncTheme();}else{const img=b.querySelector("img");if(img instanceof HTMLImageElement)openDialog("Image preview",`<img class="lightbox-image" src="${esc(img.src)}" alt="${esc(img.alt)}">`);}});

installGlobalSearch({getRows:()=>read().rows,getContext:()=>({member:Boolean(read().session),online:false}),navigate});

document.addEventListener("click",e=>{if(!(e.target instanceof Element))return;if(e.target.closest("[data-home-preview]")){const f=$("#settings");if(f&&validateForm(f))$("#homepage-preview").innerHTML=homepagePreview(Object.fromEntries(new FormData(f)));}});
