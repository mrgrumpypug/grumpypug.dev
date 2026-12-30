import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { ingest } from "./ingest.mjs";
import { feedItems, importSource } from "./import-source.mjs";
import { parseDocument } from "./content-io.mjs";
import { changedUrls } from "./indexnow.mjs";
import { Repository } from "../mcp/grumpypug-mcp/github.ts";
import { schemas } from "../src/content/config.ts";

test("project destinations accept local paths and the two product homepages only", async () => {
  const { frontmatter } = parseDocument(await readFile(new URL("../src/content/projects/pinpoint.md", import.meta.url), "utf8"));
  const project = schemas.projects.strict().parse(frontmatter);
  assert.equal(project.destination, "https://pinpoint.grumpypug.dev/");
  const destination = schemas.projects.shape.destination;
  for (const url of ["/wiki/architecture/", "https://genie3d.grumpypug.dev/"]) {
    assert.ok(destination.safeParse(url).success, url);
  }
  for (const url of ["//example.com", "/\\example.com", "https://example.com/", "http://pinpoint.grumpypug.dev/", "https://pinpoint.grumpypug.dev.example.com/"]) {
    assert.equal(destination.safeParse(url).success, false, url);
  }
});

test("RSS and Atom imports retain links, remove active HTML and deduplicate by GUID or URL", async () => {
  const base = "https://example.org/";
  const rows = await feedItems(
    '<rss version="2.0"><channel><title>Test</title><item><guid>urn:one</guid><link>https://example.org/one</link><title>First</title><description><![CDATA[<p>A <strong>finding</strong>.</p><script>dropMe()</script>]]></description></item></channel></rss>',
    base,
  );
  const atom = await feedItems(
    '<feed xmlns="http://www.w3.org/2005/Atom"><title>Atom</title><entry><id>urn:two</id><title>Other</title><link href="https://example.org/two"/><summary>Second.</summary></entry></feed>',
    base,
  );
  assert.match(rows[0].body, /\*\*finding\*\*/);
  assert.doesNotMatch(rows[0].body, /dropMe/);
  const root = await mkdtemp(join(tmpdir(), "gp-ingest-"));
  try {
    const shadow = {
      frontmatter: {
        ...rows[0].frontmatter,
        sourceUrl: base + "moved",
        canonicalUrl: base + "moved",
      },
      body: "Moved",
    };
    const otherGuid = {
      frontmatter: { ...atom[0].frontmatter, sourceGuid: "different" },
      body: "Same URL",
    };
    const opts = {
      root,
      feeds: [base],
      readFeed: async () => [...rows, shadow, ...atom, otherGuid],
    };
    const added = await ingest(opts);
    assert.equal(added.length, 2);
    const { frontmatter } = parseDocument(await readFile(added[0], "utf8"));
    assert.equal(frontmatter.canonicalUrl, base + "one");
    assert.ok(schemas.log.safeParse(frontmatter).success);
    assert.deepEqual(await ingest(opts), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("BibTeX preserves the DOI and Markdown preserves the canonical URL", async () => {
  const [bib] = await importSource(
    "bibtex",
    "@article{example,title={A test},author={Smith, Alice},year={2025},doi={10.1234/example}}",
  );
  assert.equal(bib.frontmatter.canonicalUrl, "https://doi.org/10.1234/example");
  const [md] = await importSource(
    "markdown",
    "---\ncanonicalUrl: https://example.org/story\n---\nBody",
  );
  assert.equal(md.frontmatter.canonicalUrl, "https://example.org/story");
});
test("IndexNow compares additions, changes and removals below the configured base", () => {
  assert.deepEqual(
    changedUrls(
      { "/a/": "1", "/gone/": "2" },
      { "/a/": "1", "/new/": "8" },
      new URL("https://example.org/repo/"),
    ),
    ["https://example.org/repo/gone/", "https://example.org/repo/new/"],
  );
});
for (const mode of ["pr", "draft", "direct"])
  test("publisher " + mode + " reuses the nested wiki path", async () => {
    const calls = [];
    const data = {
      title: "Title",
      description: "A note",
      date: "2026-01-01",
      updated: "2026-01-01",
      version: "0.1",
    };
    async function request(url, opts) {
      const path = new URL(url).pathname.replace("/repos/owner/repo", "");
      const body = JSON.parse(opts.body || "null");
      calls.push({ path, method: opts.method, body });
      let value;
      if (path === "/git/ref/heads/main")
        value = { object: { sha: "main-sha" } };
      else if (path === "/git/commits/main-sha")
        value = { tree: { sha: "tree" } };
      else if (path === "/git/trees/tree")
        value = {
          tree: [
            {
              path: "src/content/wiki/nested/index.md",
              type: "blob",
              sha: "old",
            },
          ],
        };
      else if (path.startsWith("/git/ref/heads/publish/"))
        return new Response(null, { status: 404 });
      else if (path === "/git/trees") value = { sha: "new-tree" };
      else if (path === "/git/commits") value = { sha: "new-commit" };
      else if (path === "/git/refs" || path === "/git/refs/heads/main")
        value = {};
      else if (path === "/pulls")
        value =
          opts.method === "GET"
            ? []
            : { draft: body.draft, html_url: "https://example.org/pr" };
      else throw Error(path);
      return Response.json(value);
    }
    const repo = new Repository("owner/repo", "test", request);
    const outcome = await repo.publish(
      "wiki",
      "nested",
      data,
      "## Text",
      mode === "pr" ? undefined : mode,
    );
    assert.equal(outcome.path, "src/content/wiki/nested/index.md");
    assert.match(
      calls.find((c) => c.path === "/git/trees").body.tree[0].content,
      /updatedDate:/,
    );
    assert.equal(
      calls.some((c) => c.method === "PATCH"),
      mode === "direct",
    );
    if (mode !== "direct")
      assert.equal(
        calls.find((c) => c.path === "/pulls" && c.method === "POST").body
          .draft,
        mode === "draft",
      );
    else assert.equal(calls.at(-1).body.force, false);
  });
