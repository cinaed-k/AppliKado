import { readFile } from "node:fs/promises";
import {
  categories,
  defaults,
  esc,
  people,
  media,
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
export function template(page, rows, id = "") {
  const state = {
    rows,
    saved: [],
    settings: defaults,
    media,
    users: new Map(people.map((p) => [p.id, p])),
    session: "",
    submissions: [],
  };
  const title =
    rows.find((r) => r.id === id)?.title ||
    categories.find((c) => c[0] === page)?.[1] ||
    {
      index: "Student opportunity field guide",
      explore: "Explore opportunities",
      cms: "Editorial desk",
      faq: "FAQs",
    }[page] ||
    page[0].toUpperCase() + page.slice(1);
  let content;
  if (page === "index") content = home(state);
  else if (["explore", "saved", ...categories.map((c) => c[0])].includes(page))
    content = directory(page, state);
  else if (page === "opportunity")
    content = id
      ? detail(id, state)
      : "<section class='wrap page'><h1>Opportunity details</h1><p>Loading the local listing…</p></section>";
  else if (page === "cms") content = cms(state, new URLSearchParams());
  else if (page === "contact") content = guestGate("Message the editors", "Sign in before sending a message.");
  else content = info(page, state);
  return `<!doctype html><html lang="en-PH"><head><meta charset="utf-8"><base href="/"><script>try{document.documentElement.dataset.theme=localStorage.getItem("ak.theme")==="dark"?"dark":"light";}catch{}</script><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1b1558"><title>${esc(title)} | AppliKado</title><link rel="stylesheet" href="styles.css"><link rel="preload" href="fonts/display.woff2" as="font" type="font/woff2" crossorigin><meta name="description" content="Discover scholarships, internships, competitions, events and free courses for Filipino students with AppliKado, an academic opportunity directory."><meta property="og:site_name" content="AppliKado"><meta property="og:title" content="${esc(title)} | AppliKado"><link rel="icon" type="image/png" sizes="64x64" href="media/favicon.png"><link rel="apple-touch-icon" href="media/app-192.png"></head><body data-page="${page}" data-id="${esc(id)}"><a class="skip" href="#main">Skip to content</a><header>${header(state)}</header><div id="warning" role="alert"></div><noscript><p class="notice">Browsing is available. Enable JavaScript for filters, forms, saving and the demo CMS.</p></noscript><main id="main">${content}</main><footer>${footer}</footer><dialog id="dialog" aria-labelledby="dialog-title"></dialog><div id="toast" role="status"></div><script type="module" src="app.mjs"></script><script type="module" src="motion.mjs"></script></body></html>`;
}
export async function render(page = "explore") {
  const rows = JSON.parse(
    await readFile(new URL("./opportunities.json", import.meta.url), "utf8"),
  );
  validate(rows);
  return template(page, rows);
}
