import {
  mkdir,
  rm,
  copyFile,
  cp,
  readFile,
  writeFile,
  readdir,
} from "node:fs/promises";
import { publicRoutes, template, validate } from "../src/render.mjs";
import { campusImages, publicListing } from "../src/catalog.mjs";
const src = new URL("../src/", import.meta.url),
  dist = new URL("../dist/", import.meta.url);
const rows = JSON.parse(
  await readFile(new URL("opportunities.json", src), "utf8"),
);
validate(rows);
await Promise.all(
  Object.values(campusImages).map(({ file }) =>
    readFile(new URL("media/" + file, src)),
  ),
);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const dir of ["media", "fonts"])
  await cp(new URL(dir, src), new URL(dir, dist), { recursive: true });
for (const name of await readdir(src)) {
  if (name !== "render.mjs" && /\.(mjs|css|json)$/.test(name))
    await copyFile(new URL(name, src), new URL(name, dist));
}
const published = rows.filter(publicListing);
await writeFile(new URL("index.html",dist),template("index",published));
for (const { path, html } of publicRoutes(rows)) {
  const output = new URL(path, dist);
  await mkdir(new URL("./", output), { recursive: true });
  await writeFile(output, html);
}
await writeFile(new URL("_redirects",dist),"/* /index.html 200\n");
console.log("Offline edition ready in dist/ with pre-rendered public routes.");
