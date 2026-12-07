import {
  mkdir,
  rm,
  copyFile,
  cp,
  readFile,
  writeFile,
  readdir,
  unlink,
} from "node:fs/promises";
import { pages, template, validate } from "../src/render.mjs";
const src = new URL("../src/", import.meta.url),
  dist = new URL("../dist/", import.meta.url);
const rows = JSON.parse(
  await readFile(new URL("opportunities.json", src), "utf8"),
);
validate(rows);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const dir of ["media", "fonts"])
  await cp(new URL(dir, src), new URL(dir, dist), { recursive: true });
for (const name of await readdir(src)) {
  if (name !== "render.mjs" && /\.(mjs|css|json)$/.test(name))
    await copyFile(new URL(name, src), new URL(name, dist));
}
const published = rows.filter(r=>r.status === "published");
await writeFile(new URL("index.html",dist),template("index",published));
await writeFile(new URL("_redirects",dist),"/* /index.html 200\n");
console.log("Offline SPA ready in dist/ (one HTML document).");
