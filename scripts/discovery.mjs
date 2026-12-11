import { readFile, writeFile, readdir, copyFile, mkdir, realpath } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, relative, dirname, sep } from "node:path";
import { parse } from "parse5";
import { generateOg } from "./og.mjs";

const dist = "dist";
const site = new URL("https://grumpypug.dev");
const absolute = (route) => new URL(route.replace(/^\//, ""), site).href;
const pages = [],
  hashes = {};
const media = new Set();
const mediaPrefix = "/media/";
function collectMedia(node, pageUrl) {
  for (const { name, value } of node.attrs || []) {
    if (!["src", "href", "poster", "srcset"].includes(name)) continue;
    const values = name === "srcset" ? value.split(",").map((part) => part.trim().split(/\s+/)[0]) : [value];
    for (const candidate of values) {
      let url;
      try { url = new URL(candidate, pageUrl); } catch { continue; }
      if (url.origin !== site.origin || !url.pathname.startsWith(mediaPrefix)) continue;
      const filename = decodeURIComponent(url.pathname.slice(mediaPrefix.length));
      if (!filename || filename.endsWith("/")) continue;
      if (filename.includes("\\") || filename.split("/").some((part) => !part || part.startsWith("."))) {
        throw Error("Invalid published media path");
      }
      media.add(filename);
    }
  }
  for (const child of node.childNodes || []) collectMedia(child, pageUrl);
}
async function scan(dir) {
  for (const file of await readdir(dir, { withFileTypes: true })) {
    const filename = join(dir, file.name);
    if (file.isDirectory()) {
      // English share images are reused by the localized copies.
      if (dir === dist && ['en', 'cs', 'zh-hans', 'zh-hant'].includes(file.name)) continue;
      await scan(filename);
      continue;
    }
    if (file.name !== "index.html") continue;
    const html = await readFile(filename, "utf8");
    if (/http-equiv="refresh"/i.test(html)) continue;
    const route =
      "/" +
      relative(dist, dirname(filename)).split(sep).filter(Boolean).join("/");
    const path = route === "/" ? route : route + "/";
    collectMedia(parse(html), absolute(path));
    const graph = JSON.parse(
      html.match(
        /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/,
      )[1],
    )["@graph"];
    const page = graph.find((node) => node["@type"] === "WebPage");
    pages.push({ path, title: page.name, collection: path.split("/")[1] });
    hashes[path] = createHash("sha256").update(html).digest("hex");
  }
}
await scan(dist);
const mediaRoot = await realpath("src/assets/media");
for (const filename of media) {
  const source = await realpath(join(mediaRoot, filename));
  if (!source.startsWith(mediaRoot + sep)) throw Error("Media outside the CMS directory");
  const destination = join(dist, "media", filename);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
}
await generateOg(pages, dist);
if (process.env.ENABLE_SEARCH_INDEXING === "true") {
  const sitemap = Object.keys(hashes)
    .sort()
    .map(
      (p) => "<url><loc>" + absolute(p).replaceAll("&", "&amp;") + "</loc></url>",
    )
    .join("\n");
  await writeFile(
    join(dist, "sitemap.xml"),
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      sitemap +
      "</urlset>",
  );
  await writeFile(
    join(dist, "sitemap-index.xml"),
    '<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>' +
      absolute("sitemap.xml") +
      "</loc></sitemap></sitemapindex>",
  );
  const key = (await readFile(new URL("./indexnow-key.txt", import.meta.url), "utf8")).trim();
  await writeFile(join(dist, key + ".txt"), key + "\n");
  await writeFile(join(dist, "robots.txt"), "User-agent: *\nAllow: /\n\nSitemap: " + absolute("sitemap-index.xml") + "\n");
}
await writeFile(join(dist, "publication-hashes.json"), JSON.stringify(hashes));
