import { createHash } from "node:crypto";
import {
  contentSlug,
  parseDocument,
  serializeDocument,
} from "../../scripts/content-io.mjs";
import { schemas, type Collection } from "../../src/content/config.ts";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
type Mode = "draft" | "pr" | "direct";
type GitEntry = { path: string; sha: string; type: string };
export class Repository {
  private root: string;
  constructor(
    repo: string,
    private token: string,
    private request: typeof fetch = fetch,
  ) {
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !token)
      throw Error("Set GRUMPYPUG_GH_REPO=owner/repo and GRUMPYPUG_GH_TOKEN.");
    this.root = "https://api.github.com/repos/" + repo;
  }
  async api(
    path: string,
    method = "GET",
    body?: unknown,
    accepted: number[] = [],
  ) {
    const res = await this.request(this.root + path, {
      method,
      headers: {
        Authorization: "Bearer " + this.token,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (accepted.includes(res.status)) return null;
    if (!res.ok)
      throw Error(
        "GitHub " +
          method +
          " " +
          path.split("?")[0] +
          " returned HTTP " +
          res.status,
      );
    return res.status === 204 ? null : res.json();
  }
  async snapshot() {
    const ref = await this.api("/git/ref/heads/main");
    const sha = ref.object.sha;
    const commit = await this.api("/git/commits/" + sha);
    const tree = await this.api(
      "/git/trees/" + commit.tree.sha + "?recursive=1",
    );
    if (tree.truncated)
      throw Error(
        "The repository tree is truncated. Content cannot be checked safely.",
      );
    return {
      sha,
      tree: commit.tree.sha,
      files: tree.tree.filter((f: GitEntry) => f.type === "blob") as GitEntry[],
    };
  }
  async list(collection: Collection, tag?: string, status?: string) {
    const prefix = "src/content/" + collection + "/";
    const snapshot = await this.snapshot();
    const entries = [];
    for (const file of snapshot.files.filter(
      (f) => f.path.startsWith(prefix) && /\.mdx?$/.test(f.path),
    )) {
      const blob = await this.api("/git/blobs/" + file.sha);
      const { frontmatter } = parseDocument(
        Buffer.from(blob.content, "base64").toString("utf8"),
      );
      if (
        (tag && !frontmatter.tags?.includes(tag)) ||
        (status && frontmatter.status !== status)
      )
        continue;
      entries.push({
        slug: contentSlug(file.path.slice(prefix.length)),
        ...frontmatter,
      });
    }
    return entries;
  }
  async publish(
    collection: Collection,
    slug: string,
    frontmatter: Record<string, unknown>,
    body: string,
    mode: Mode = "pr",
  ) {
    if (
      !slugPattern.test(slug) ||
      (collection === "projects" && slug.includes("/"))
    )
      throw Error("Use a supported lowercase content slug.");
    if (slug === "rss.xml" || slug === "index" || slug.endsWith("/index"))
      throw Error("Use the public slug of the entry.");
    const today = new Date().toISOString().slice(0, 10);
    const data = {
      ...frontmatter,
      updatedDate: today,
      ...(["wiki", "log"].includes(collection) ? { updated: today } : {}),
    };
    schemas[collection].strict().parse(data);
    const prefix = "src/content/" + collection + "/";
    const snapshot = await this.snapshot();
    const matches = snapshot.files.filter(
      (f) =>
        f.path.startsWith(prefix) &&
        /\.mdx?$/.test(f.path) &&
        contentSlug(f.path.slice(prefix.length)) === slug,
    );
    if (matches.length > 1) throw Error("Multiple files use that slug.");
    const existing = matches[0];
    const path = existing?.path || prefix + slug + ".md";
    const content = serializeDocument(data, body);
    const encoded = Buffer.from(content);
    const blobSha = createHash("sha1")
      .update("blob " + encoded.length + "\0")
      .update(encoded)
      .digest("hex");
    if (existing?.sha === blobSha) return { state: "unchanged", path };
    const branch =
      "publish/" +
      createHash("sha256")
        .update(path + "\n" + content + "\n" + mode)
        .digest("hex")
        .slice(0, 24);
    const title = "Publish " + String(frontmatter.title || slug);
    const prior =
      mode !== "direct" &&
      (await this.api("/git/ref/heads/" + branch, "GET", undefined, [404]));
    if (!prior) {
      const tree = await this.api("/git/trees", "POST", {
        base_tree: snapshot.tree,
        tree: [{ path, mode: "100644", type: "blob", content }],
      });
      const commit = await this.api("/git/commits", "POST", {
        message: title,
        tree: tree.sha,
        parents: [snapshot.sha],
      });
      if (mode === "direct") {
        await this.api("/git/refs/heads/main", "PATCH", {
          sha: commit.sha,
          force: false,
        });
        return { state: "committed", path, commit: commit.sha };
      }
      const created = await this.api(
        "/git/refs",
        "POST",
        { ref: "refs/heads/" + branch, sha: commit.sha },
        [422],
      );
      if (!created) await this.api("/git/ref/heads/" + branch);
    }
    const head = encodeURIComponent(this.root.split("/").at(-2) + ":" + branch);
    const findPr = async () =>
      (await this.api("/pulls?state=open&base=main&head=" + head))[0];
    let pr = await findPr();
    if (!pr)
      pr =
        (await this.api(
          "/pulls",
          "POST",
          {
            title,
            body: "Review the content and frontmatter before merging.",
            head: branch,
            base: "main",
            draft: mode === "draft",
          },
          [422],
        )) || (await findPr());
    if (!pr)
      throw Error(
        "The content branch exists, but GitHub could not open the pull request.",
      );
    return { state: pr.draft ? "draft" : "pr", path, url: pr.html_url };
  }
}
