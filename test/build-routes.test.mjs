import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  campusImages,
  categories,
  esc,
  listingCampus,
  publicListing,
  validate,
} from "../src/catalog.mjs";
import { parseRoute } from "../src/router.mjs";
import { template } from "../src/render.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = new URL("../dist/", import.meta.url);
const rows = JSON.parse(
  readFileSync(new URL("../src/opportunities.json", import.meta.url), "utf8"),
);
validate(rows);
const published = rows.filter(publicListing);

function build(script, online = false) {
  const env = online
    ? {
        ...process.env,
        SUPABASE_URL: "https://ci.supabase.co",
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_ci_placeholder",
        AK_VAPID_PUBLIC_KEY: "",
        ENABLE_GOOGLE_AUTH: "false",
      }
    : process.env;
  const result = spawnSync(process.execPath, [script], {
    cwd: root,
    env,
    encoding: "utf8",
  });
  assert.equal(
    result.status,
    0,
    `${script} failed:\n${result.stdout || ""}\n${result.stderr || ""}`,
  );
}

function outputFilePath(path) {
  return fileURLToPath(new URL(path, dist));
}

function readOutput(path) {
  return readFileSync(outputFilePath(path), "utf8");
}

function assertLocalImages(edition) {
  const fallbackSource = readFileSync(
    new URL("../src/media/campus.webp", import.meta.url),
  );
  assert.deepEqual(
    readFileSync(outputFilePath("media/campus.webp")),
    fallbackSource,
    `${edition}: bundled local illustrative fallback`,
  );
  for (const image of Object.values(campusImages)) {
    const source = readFileSync(
      new URL("../src/media/" + image.file, import.meta.url),
    );
    assert.deepEqual(
      readFileSync(outputFilePath("media/" + image.file)),
      source,
      `${edition}: bundled original ${image.file}`,
    );
  }
  assert.ok(
    readOutput("index.html").includes("/media/location-qcu.jpg"),
    `${edition}: local QCU home image`,
  );
  assert.doesNotMatch(
    readOutput("index.html"),
    /<img\b[^>]*src="https:\/\/upload\.wikimedia\.org/i,
    `${edition}: generated images do not hotlink Wikimedia`,
  );
  for (const [slug, , category] of categories) {
    const html = readOutput(slug + "/index.html");
    for (const row of published.filter(
      (entry) => entry.category === category && listingCampus(entry),
    )) {
      assert.ok(
        html.includes(`/media/location-${listingCampus(row)}.jpg`),
        `${edition}: ${slug} route uses its local location photo`,
      );
    }
  }
  for (const row of published.filter((entry) => listingCampus(entry))) {
    const html = readOutput("listing-" + encodeURIComponent(row.id) + ".html");
    assert.ok(
      html.includes(`/media/location-${listingCampus(row)}.jpg`),
      `${edition}: detail route uses its local location photo`,
    );
  }
}

function mainContent(html) {
  return html.match(/<main id="main"(?: tabindex="-1")?>([\s\S]*?)<\/main>/)?.[1] || "";
}

function assertPublicRoutes(edition, online = false) {
  const entry = online ? "online.mjs" : "app.mjs";
  assert.match(
    readOutput("index.html"),
    /<main id="main" tabindex="-1">/,
    `${edition}: homepage main landmark is programmatically focusable`,
  );
  for (const [slug, label, recordCategory, description] of categories) {
    const cleanRoute = readOutput(slug + "/index.html");
    const legacyRoute = readOutput(slug + ".html");
    const main = mainContent(cleanRoute);
    assert.equal(legacyRoute, cleanRoute, `${edition}: category alias ${slug}`);
    assert.equal(
      cleanRoute.match(/<title>(.*?)<\/title>/s)?.[1],
      `${esc(label)} | AppliKado`,
      `${edition}: title for ${slug}`,
    );
    assert.ok(
      cleanRoute.includes(`name="description" content="${esc(description)}"`),
      `${edition}: description for ${slug}`,
    );
    assert.match(cleanRoute, new RegExp(`<body data-page="${slug}"`));
    assert.ok(main.includes(`<h1>${esc(label)}</h1>`), `${edition}: heading ${slug}`);
    assert.ok(main.includes(esc(description)), `${edition}: page description ${slug}`);
    assert.ok(main.length > 150, `${edition}: meaningful main content ${slug}`);
    assert.doesNotMatch(main, /Loading opportunities|Loading the local listing/);
    assert.ok(
      cleanRoute.indexOf("</main>") < cleanRoute.indexOf(`src="${entry}"`),
      `${edition}: seeded category content appears before its application script`,
    );
    const matching = published.filter((row) => row.category === recordCategory);
    if (matching.length) {
      assert.ok(
        matching.some((row) => main.includes(esc(row.title))),
        `${edition}: seeded ${recordCategory} listings`,
      );
    } else {
      assert.match(main, /No matches here\./, `${edition}: empty category fallback`);
    }
    const route = parseRoute("/" + slug, "https://applikado.example/");
    assert.equal(route?.page, slug, `${edition}: SPA route ${slug}`);
  }

  for (const row of published) {
    const path = "listing-" + encodeURIComponent(row.id) + ".html";
    const html = readOutput(path);
    const main = mainContent(html);
    assert.equal(
      html.match(/<title>(.*?)<\/title>/s)?.[1],
      `${esc(row.title)} | AppliKado`,
      `${edition}: detail title ${row.id}`,
    );
    assert.ok(
      html.includes(`name="description" content="${esc(row.summary)}"`),
      `${edition}: detail description ${row.id}`,
    );
    assert.match(html, new RegExp(`<body data-page="opportunity" data-id="${row.id}"`));
    assert.ok(main.includes(esc(row.title)), `${edition}: detail heading ${row.id}`);
    assert.ok(main.includes(esc(row.summary)), `${edition}: detail summary ${row.id}`);
    assert.ok(main.includes(esc(row.details)), `${edition}: detail requirements ${row.id}`);
    assert.ok(
      html.indexOf("</main>") < html.indexOf(`src="${entry}"`),
      `${edition}: seeded detail content appears before its application script`,
    );
    assert.doesNotMatch(main, /Loading the local listing/);

    const slugRoute = parseRoute("/" + path, "https://applikado.example/");
    const queryRoute = parseRoute(
      "/opportunity?id=" + encodeURIComponent(row.id),
      "https://applikado.example/",
    );
    assert.equal(slugRoute?.id, row.id, `${edition}: slug detail routing ${row.id}`);
    assert.equal(queryRoute?.id, row.id, `${edition}: query SPA route ${row.id}`);
  }

  const notFound = readOutput("404.html");
  assert.equal(
    notFound.match(/<title>(.*?)<\/title>/s)?.[1],
    "Page not found | AppliKado",
  );
  assert.match(mainContent(notFound), /Page not found/);
  assert.equal(parseRoute("/invalid-route", "https://applikado.example/"), null);

  if (online) {
    const category = readOutput("scholarships/index.html");
    assert.ok(category.includes('data-url="https://ci.supabase.co"'));
    assert.ok(category.includes('data-key="sb_publishable_ci_placeholder"'));
    assert.ok(category.includes('src="online.mjs"'));
    assert.ok(category.includes('src="src/motion.mjs"'));
    assert.match(readOutput("online/client.mjs"), /hydrateOpportunityContent/);
    assert.match(readOutput("src/opportunity-content.mjs"), /export async function hydrateOpportunityContent/);
  }
}

test("production builds emit route-specific seeded HTML and retain SPA routes", async () => {
  build("scripts/build.mjs");
  assertPublicRoutes("offline");
  assertLocalImages("offline");
  const offlineRouter = await import(pathToFileURL(outputFilePath("router.mjs")).href + "?phase2a-offline");
  assert.equal(offlineRouter.parseRoute("/scholarships")?.page, "scholarships");
  assert.equal(offlineRouter.parseRoute("/listing-" + published[0].id + ".html")?.id, published[0].id);

  build("online/build.mjs", true);
  assertPublicRoutes("online", true);
  assertLocalImages("online");
  const onlineRouter = await import(pathToFileURL(outputFilePath("src/router.mjs")).href + "?phase2a-online");
  const onlineCatalog = await import(pathToFileURL(outputFilePath("src/catalog.mjs")).href + "?phase2a-online");
  assert.equal(onlineRouter.parseRoute("/listing-" + published[0].id + ".html")?.id, published[0].id);
  assert.equal(onlineCatalog.url(published[0].id), "listing-" + published[0].id + ".html");
  assert.equal(onlineCatalog.url("local-demo"), "opportunity.html?id=local-demo");

  const hostile = {
    ...published[0],
    id: "escape-fixture",
    title: '<img src=x onerror="alert(1)">',
    summary: '"><script>alert(1)</script>',
    details: "<svg/onload=alert(1)>",
  };
  const escaped = template("opportunity", [hostile], hostile.id);
  assert.ok(escaped.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"));
  assert.ok(escaped.includes("&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"));
  assert.ok(escaped.includes("&lt;svg/onload=alert(1)&gt;"));
  assert.doesNotMatch(escaped, /<img src=x onerror=/);
  assert.doesNotMatch(escaped, /<script>alert\(1\)<\/script>/);
  assert.doesNotMatch(escaped, /<svg\/onload=/);
});
