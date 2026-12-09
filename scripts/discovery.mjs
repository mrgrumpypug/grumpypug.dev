import { readFile, writeFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, relative, dirname, sep } from "node:path";
import { generateOg } from "./og.mjs";

const dist = "dist",
  base = (process.env.BASE_PATH || "").replace(/\/$/, "");
const site = new URL(
  base + "/",
  process.env.SITE_URL || "https://grumpypug.dev",
);
const absolute = (route) => new URL(route.replace(/^\//, ""), site).href;
const pages = [],
  hashes = {};
async function scan(dir) {
  for (const file of await readdir(dir, { withFileTypes: true })) {
    const filename = join(dir, file.name);
    if (file.isDirectory()) {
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
await generateOg(pages, dist);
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
const robots = (await readFile("public/robots.txt", "utf8")).replace(
  /^Sitemap:.*$/m,
  "Sitemap: " + absolute("sitemap-index.xml"),
);
await writeFile(
  join(dist, "robots.txt"),
  process.env.ALLOW_GPTBOT === "false"
    ? robots.replace("GPTBot\nAllow", "GPTBot\nDisallow")
    : robots,
);
await writeFile(join(dist, "publication-hashes.json"), JSON.stringify(hashes));
