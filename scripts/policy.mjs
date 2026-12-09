import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

// Authorize only the pre-paint bootstrap. A new inline script in a content
// file must never add itself to the policy simply by appearing in the build.
const bootstrap = await fs.readFile(
  new URL("../src/theme-init.js", import.meta.url),
  "utf8",
);
const digest = createHash("sha256").update(bootstrap).digest("base64");
const robotsMeta = process.env.ENABLE_SEARCH_INDEXING === "true"
  ? ""
  : '<meta name="robots" content="noindex, nofollow">';
async function secure(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await secure(file);
      continue;
    }
    if (!file.endsWith(".html")) continue;
    let html = await fs.readFile(file, "utf8");
    const remote = html.includes('id="remark42"')
      ? " https://comments.grumpypug.dev"
      : "";
    if (!html.includes("<script>" + bootstrap + "</script>"))
      throw Error("Theme script mismatch in " + file);
    const policy = [
      "default-src 'none'",
      "script-src 'self' 'sha256-" + digest + "'" + remote,
      "script-src-attr 'none'",
      "style-src 'self'",
      "img-src 'self' data:",
      "media-src 'self'",
      "manifest-src 'self'",
      "font-src 'self'",
      "connect-src 'self'" + remote,
      remote ? "frame-src" + remote : "frame-src 'none'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
    ].join("; ");
    html = html.replace(
      /<head(?:\s[^>]*)?>/i,
      (match) =>
        match + robotsMeta +
        '<meta http-equiv="Content-Security-Policy" content="' +
        policy +
        '">',
    );
    await fs.writeFile(file, html);
  }
}
await secure("dist");
