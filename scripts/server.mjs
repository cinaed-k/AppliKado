import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { parseRoute } from "../src/router.mjs";
import { fileURLToPath } from "node:url";
if (!process.argv.includes("--production")) await import("./build.mjs");
const root = fileURLToPath(new URL("../dist", import.meta.url));
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".mjs": "text/javascript",
  ".js": "text/javascript",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".json": "application/json",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};
const server = createServer(async (req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  try {
    const path = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    let file = resolve(root, "." + (path === "/" ? "/index.html" : path));
    if (parseRoute(path)||!extname(path)||path.endsWith(".html")&&path!=="/offline.html") file = resolve(root, "index.html");
    if (!file.startsWith(root + sep) || !types[extname(file)])
      throw Error("Unknown route");
    const body = await readFile(file);
    res
      .writeHead(200, {
        "Content-Type": types[extname(file)],
        "Cache-Control": "no-cache",
      })
      .end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(404).end("Page not found");
  }
});
server.listen(Number(process.env.PORT || 3000), "127.0.0.1", () => {
  const address = server.address();
  if (address && typeof address !== "string")
    console.log("AppliKado: http://127.0.0.1:" + address.port);
});
