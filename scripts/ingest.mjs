import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { importSource } from "./import-source.mjs";
import { parseDocument, serializeDocument } from "./content-io.mjs";

function identities(data) {
  return [data.sourceGuid, data.sourceUrl, data.canonicalUrl]
    .filter(Boolean)
    .map(String);
}
async function remember(dir, seen) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await remember(path, seen);
    else if (/\.mdx?$/.test(entry.name)) {
      const { frontmatter } = parseDocument(await readFile(path, "utf8"));
      identities(frontmatter).forEach((id) => seen.add(id));
    }
  }
}

export async function ingest({
  root = "src/content",
  feeds,
  readFeed = (url) => importSource("rss", url),
}) {
  const seen = new Set(),
    pending = [];
  await remember(root, seen);
  for (const feed of feeds) {
    const {
      url,
      collection = "log",
      defaults = {},
    } = typeof feed === "string" ? { url: feed } : feed;
    if (!["log", "wiki"].includes(collection))
      throw Error("Feed target must be log or wiki.");
    for (const { frontmatter, body } of await readFeed(url)) {
      if (identities(frontmatter).some((id) => seen.has(id))) continue;
      const today = new Date().toISOString().slice(0, 10);
      const data = {
        ...(collection === "log" ? { category: "Build Log" } : {}),
        version: "0.1",
        tags: [],
        ...defaults,
        ...frontmatter,
        date: frontmatter.date || today,
        updated: today,
        updatedDate: today,
      };
      const hash = createHash("sha256")
        .update(data.sourceUrl)
        .digest("hex")
        .slice(0, 12);
      const title =
        data.title
          .normalize("NFKD")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .slice(0, 64)
          .replace(/^-|-$/g, "") || "item";
      pending.push({
        path: join(root, collection, title + "-" + hash + ".md"),
        text: serializeDocument(data, body),
      });
      identities(data).forEach((id) => seen.add(id));
    }
  }
  for (const file of pending) {
    await mkdir(join(file.path, ".."), { recursive: true });
    await writeFile(file.path, file.text, { flag: "wx" });
  }
  return pending.map((p) => p.path);
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const config = JSON.parse(await readFile("feeds.config.json", "utf8"));
  const added = await ingest(config);
  console.log(added.length + " new feed entries prepared for review.");
}
