import { readFile } from "node:fs/promises";
import {
  categories,
  defaults,
  esc,
  people,
  media,
  publicListing,
  validate,
} from "./catalog.mjs";
import { home, directory, header, footer, detail, guestGate } from "./public.mjs";
import { info } from "./info.mjs";
import { cms } from "./admin.mjs";
export { validate };
export const pages = [
  "index",
  "explore",
  ...categories.map((c) => c[0]),
  "opportunity",
  "saved",
  "about",
  "resources",
  "deadlines",
  "faq",
  "contact",
  "login",
  "register",
  "cms",
];
/**
 * @param {{online?: boolean, clientScript?: string, motionScript?: string, publicConfig?: {url: string, key: string, pushKey?: string, google?: boolean}}} [options]
 */
export function template(page, rows, id = "", options = {}) {
  const online = options.online === true;
  const users = new Map(people.map((p) => [p.id, p]));
  if (online) users.clear();
  const state = {
    rows,
    saved: [],
    settings: defaults,
    media,
    users,
    session: "",
    submissions: [],
    online,
    authState: online ? "pending" : "guest",
    page,
  };
  const listing = rows.find((r) => r.id === id && publicListing(r));
  const category = categories.find((c) => c[0] === page);
  const title =
    listing?.title ||
    category?.[1] ||
    (page === "not-found"
      ? "Page not found"
      : page === "opportunity"
        ? "Listing unavailable"
        : {
      index: "Student opportunity field guide",
      explore: "Explore opportunities",
      cms: "Editorial desk",
      faq: "FAQs",
          }[page] ||
          page[0].toUpperCase() + page.slice(1));
  const description =
    listing?.summary ||
    category?.[3] ||
    (page === "not-found" || page === "opportunity"
      ? "This AppliKado page is unavailable or the address may be incorrect."
      : "Discover scholarships, internships, competitions, events and free courses for Filipino students with AppliKado, an academic opportunity directory.");
  const clientScript =
    options.clientScript || (online ? "online.mjs" : "app.mjs");
  const motionScript =
    options.motionScript || (online ? "src/motion.mjs" : "motion.mjs");
  const config = options.publicConfig;
  const runtimeAttributes = online
    ? ' data-url="' +
      esc(config?.url || "") +
      '" data-key="' +
      esc(config?.key || "") +
      '" data-push-key="' +
      esc(config?.pushKey || "") +
      '" data-google="' +
      Boolean(config?.google) +
      '"'
    : "";
  let content;
  if (page === "index") content = home(state);
  else if (["explore", "saved", ...categories.map((c) => c[0])].includes(page))
    content = directory(page, state);
  else if (page === "opportunity") content = detail(id, state);
  else if (page === "not-found")
    content =
      '<section class="wrap page"><h1>Page not found</h1><p>This page may have moved or the address may be incorrect.</p><a href="/explore">Explore opportunities</a></section>';
  else if (page === "cms") content = cms(state, new URLSearchParams());
  else if (page === "contact") content = guestGate("Message the editors", "Sign in before sending a message.");
  else content = info(page, state);
  const noscript = online
    ? "Browsing is available. Enable JavaScript for filters, forms and account features."
    : "Browsing is available. Enable JavaScript for filters, forms, saving and the demo CMS.";
  return `<!doctype html><html lang="en-PH"><head><meta charset="utf-8"><base href="/"><script>try{document.documentElement.dataset.theme=localStorage.getItem("ak.theme")==="dark"?"dark":"light";}catch{}</script><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1b1558"><title>${esc(title)} | AppliKado</title><link rel="stylesheet" href="styles.css"><link rel="preload" href="fonts/display.woff2" as="font" type="font/woff2" crossorigin><meta name="description" content="${esc(description)}"><meta property="og:site_name" content="AppliKado"><meta property="og:title" content="${esc(title)} | AppliKado"><link rel="icon" type="image/png" sizes="64x64" href="media/favicon.png"><link rel="apple-touch-icon" href="media/app-192.png"></head><body data-page="${esc(page)}" data-id="${esc(id)}"${runtimeAttributes}><a class="skip" href="#main">Skip to content</a><header>${header(state)}</header><div id="warning" role="alert"></div><noscript><p class="notice">${noscript}</p></noscript><main id="main" tabindex="-1">${content}</main><footer>${footer}</footer><dialog id="dialog" aria-labelledby="dialog-title"></dialog><div id="toast" role="status"></div><script type="module" src="${esc(clientScript)}"></script><script type="module" src="${esc(motionScript)}"></script></body></html>`;
}
export function publicRoutes(rows, options = {}) {
  const published = rows.filter(publicListing);
  const routes = [];
  for (const [slug] of categories) {
    const html = template(slug, published, "", options);
    routes.push(
      { path: slug + ".html", html },
      { path: slug + "/index.html", html },
    );
  }
  for (const row of published) {
    routes.push({
      path: "listing-" + encodeURIComponent(row.id) + ".html",
      html: template("opportunity", published, row.id, options),
    });
  }
  routes.push({
    path: "404.html",
    html: template("not-found", published, "", options),
  });
  return routes;
}

export async function render(page = "explore") {
  const rows = JSON.parse(
    await readFile(new URL("./opportunities.json", import.meta.url), "utf8"),
  );
  validate(rows);
  return template(page, rows);
}
