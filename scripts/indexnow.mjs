import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
export function changedUrls(previous, current, site) {
  return [...new Set([...Object.keys(previous), ...Object.keys(current)])]
    .filter(
      (path) => previous[path] !== current[path] && /^\/(?!\/)/.test(path),
    )
    .map((path) => new URL(path.slice(1), site).href)
    .filter((url) => url.startsWith(site.href));
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (process.env.ENABLE_SEARCH_INDEXING !== "true") {
    console.log("Search indexing is disabled. No URLs submitted.");
    process.exit(0);
  }
  const base = (process.env.BASE_PATH || "").replace(/\/$/, "");
  const site = new URL(
    base + "/",
    process.env.SITE_URL || "https://grumpypug.dev",
  );
  const key = (
    await readFile(
      new URL(
        "./indexnow-key.txt",
        import.meta.url,
      ),
      "utf8",
    )
  ).trim();
  const previous = JSON.parse(await readFile(process.argv[2], "utf8"));
  const current = JSON.parse(
    await readFile("dist/publication-hashes.json", "utf8"),
  );
  const urls = changedUrls(previous, current, site);
  for (let i = 0; i < urls.length; i += 10000) {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        host: site.host,
        key,
        keyLocation: new URL(key + ".txt", site).href,
        urlList: urls.slice(i, i + 10000),
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw Error("IndexNow returned HTTP " + res.status);
  }
  console.log(urls.length + " changed URLs submitted.");
}
