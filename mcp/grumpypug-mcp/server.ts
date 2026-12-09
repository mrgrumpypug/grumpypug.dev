import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { names, schemas } from "../../src/content/config.ts";
import { Repository } from "./github.ts";
import { importSource } from "../../scripts/import-source.mjs";

function createServer() {
  const server = new McpServer({ name: "grumpypug-mcp", version: "1.0.0" });
  const collection = z.enum(names);
  const fields = {
    collection,
    frontmatter: z.record(z.unknown()),
    body: z.string(),
  };
  const result = (data: unknown) => ({
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  });
  const repo = () =>
    new Repository(
      process.env.GRUMPYPUG_GH_REPO || "",
      process.env.GRUMPYPUG_GH_TOKEN || "",
    );
  server.registerTool(
    "list_content",
    {
      description: "List current main-branch slugs and metadata.",
      inputSchema: {
        collection,
        tag: z.string().optional(),
        status: z.string().optional(),
      },
    },
    async ({ collection, tag, status }) =>
      result(await repo().list(collection, tag, status)),
  );
  server.registerTool(
    "validate_entry",
    {
      description:
        "Check frontmatter against the site's collection schema and accept a Markdown body.",
      inputSchema: fields,
    },
    async ({ collection, frontmatter }) => {
      const parsed = schemas[collection].strict().safeParse(frontmatter);
      return result(
        parsed.success
          ? { valid: true }
          : { valid: false, issues: parsed.error.issues },
      );
    },
  );
  server.registerTool(
    "publish_entry",
    {
      description:
        "Create a review PR by default. Draft opens a draft PR. Direct explicitly commits to main.",
      inputSchema: {
        ...fields,
        slug: z.string(),
        mode: z.enum(["pr", "draft", "direct"]).default("pr"),
      },
    },
    async ({ collection, slug, frontmatter, body, mode }) =>
      result(await repo().publish(collection, slug, frontmatter, body, mode)),
  );
  server.registerTool(
    "import_external",
    {
      description:
        "Prepare editable entries with source attribution for validation and review.",
      inputSchema: {
        source_type: z.enum(["url", "rss", "bibtex", "markdown"]),
        source: z.string(),
        target_collection: collection,
      },
    },
    async ({ source_type, source, target_collection }) => {
      const candidates = await importSource(source_type, source);
      return result(
        candidates.map((candidate) => {
          const parsed = schemas[target_collection]
            .strict()
            .safeParse(candidate.frontmatter);
          return {
            collection: target_collection,
            ...candidate,
            issues: parsed.success ? [] : parsed.error.issues,
          };
        }),
      );
    },
  );
  return server;
}

if (process.argv.includes("--http")) {
  const { serveHttp } = await import("./http.ts");
  await serveHttp(createServer);
} else {
  await createServer().connect(new StdioServerTransport());
}
