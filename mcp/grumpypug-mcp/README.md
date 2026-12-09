# grumpypug publisher

From the repository root, install the locked dependencies with `npm ci`. Configure a stdio MCP client to start Node with the following arguments, replacing the checkout path.

```json
{
  "command": "node",
  "args": ["/absolute/path/grumpypug/node_modules/tsx/dist/cli.mjs", "/absolute/path/grumpypug/mcp/grumpypug-mcp/server.ts"],
  "env": { "GRUMPYPUG_GH_REPO": "owner/repository" }
}
```

Pass `GRUMPYPUG_GH_TOKEN` through the client's secret environment. Select the single content repository for the fine-grained GitHub token and grant Contents and Pull requests read/write. Use a repository whose publishing branch is `main`.

`list_content` reads current main-branch metadata. `validate_entry` checks a proposed entry with the collection's Zod schema. `import_external` converts Markdown, BibTeX, RSS/Atom, or an HTTP(S) article into editable candidates and reports missing fields. These last two tools work without a token. `publish_entry` updates the entry's modification date, handles existing nested index files, and opens a PR by default. Choose `draft` for a draft PR. Choose `direct` only for an explicitly authorized write to main. Branch protections still apply.

For Streamable HTTP, supply a separate random secret of at least 32 characters in `GRUMPYPUG_MCP_TOKEN` and start `npm run publisher -- --http`. Connect to `http://127.0.0.1:8787/mcp` with that secret as a Bearer token. Set `GRUMPYPUG_MCP_PORT` to choose another port. Both transports run separately from the static site.
