# grumpypug.dev

A static Astro engineering notebook for local desktop software, geometry and verifiable AI. The homepage, project briefs, wiki, log and research index render to HTML. The interactive React workbench lives at `/projects/overlay-lab/`. Its shared components and data also serve the desktop scaffold and Python mock server.

## Build and preview

Use Node 22.12 or newer. From the repository root run `npm ci`, then `npm run dev`. Use `npm run build` for publication and `npm run preview` to test the resulting `dist/`. The production build validates tutorials and injects a page-specific Content Security Policy before any scripts. The pre-paint theme initializer is authorized by its exact SHA-256 hash.

## Edit content

Add Markdown or MDX files to the projects, wiki, log and research collections under `src/content/`. The collections validate frontmatter and generate the indexes and detail routes. Wiki headings feed the table of contents, folder paths form the directory tree, and word counts provide reading times. Project order and status come from frontmatter. Set `thumbnail` to a public image or muted WebM path to replace a project's drafting plate. Wiki notes accept a `tags` array. Log entries have a `category` and may include a featured image. Research entries hold the authors, year, status, venue and abstract (`description`), with optional `pdf`, `doi` and `researchGate` fields. Replace the three sample records and their draft PDFs when publishing original research. Configure the About banner in `src/data/about.json` and profile destinations in the public environment variables listed in `.env.example`. Prototype copy, FAQs, changelog and tutorial JSON live in `web/content/`.

The homepage geometry study is an original build-time SVG. The lab uses an original Blender render. IBM Plex WOFF2 assets and their licenses are in `public/fonts/`. Theme colors live in `src/styles/tokens.css`.

## Configuration

Copy `.env.example` to `.env` for local settings, or set the corresponding public GitHub repository variables for Pages. Add the owner's confirmed public email, GitHub page and support URLs. Empty account slots render as text. Email CTAs lead to the contact section until an address is configured.

Comments are off by default. To enable them, provision a self-hosted Remark42 instance at `https://comments.grumpypug.dev` with site ID `grumpypug`, set `PUBLIC_REMARK_ENABLED=true`, and rebuild. The site uses the module-based `/web/embed.mjs` distribution with light/dark custom properties. The embed must allow this site's origin. The widget uses the canonical page URL as its thread key. Remark42's domain enters CSP only on pages that mount the widget. With the flag off, those pages show the offline strip and make no request to the endpoint.

## GitHub Pages

Select GitHub Actions as the repository's Pages source. Run the included **Deploy static engineering hub** workflow to build and deploy `dist/`. The workflow reads the configured Pages origin and base path, including repository-prefixed deployments. For another static host, set `SITE_URL` and `BASE_PATH` when needed. The default origin is `https://grumpypug.dev`. Domain registration, DNS and the Remark42 service are managed separately.

## Companion tools

[mcp-server/README.md](mcp-server/README.md) contains Linux unit-test and stdio server commands. [desktop-tauri/README.md](desktop-tauri/README.md) describes the two-window Windows scaffold. The site has no dependency on either service at runtime.

## Editors and publishing

Open the content repository in Pages CMS with GitHub OAuth to edit Projects, Wiki, Log, Research and media from a phone or desktop. The repository's `.pages.yml` defines the editing fields. Uploaded images live in `src/assets/media/` and appear under `/media/` when linked from a published page. To edit the same Markdown files locally, run `npm run cms` and open `http://127.0.0.1:4321/keystatic/`. The local editor and its write API are included only in that development command.

The Astro loader and MCP publisher share the Zod definitions in `src/content/config.ts`. Preserve existing slugs when editing. New content can include a two-sentence `tldr`, tags, source and canonical URLs. The publisher setup is in [mcp/grumpypug-mcp/README.md](mcp/grumpypug-mcp/README.md). Editorial instructions are in [skills/grumpypug-publisher/SKILL.md](skills/grumpypug-publisher/SKILL.md).

## Feeds and discovery

The site publishes full-content RSS at `/rss.xml` and under each collection, JSON Feed at `/feed.json`, and machine-readable Markdown at `/llms.txt`, `/llms-full.txt` and `/<collection>/<slug>.md`. The build emits page-specific JSON-LD, sharing cards and a sitemap index. Set the repository variable `ALLOW_GPTBOT=false` to disallow GPTBot on the next build.

Add approved RSS or Atom sources to the `feeds` array in `feeds.config.json`. Each item accepts a URL string or an object with `url`, `collection` (log or wiki), and optional frontmatter `defaults`. For example, an entry can use `{"url":"https://example.org/releases.atom","collection":"wiki","defaults":{"tags":["Releases"]}}`. The checked-in list starts empty. Run `npm run ingest` to prepare local entries. The scheduled GitHub workflow carries entries forward in a draft PR and deduplicates by source identifier or URL. Enable **Allow GitHub Actions to create and approve pull requests** in the repository's Actions settings so it can open the draft.

Merging to main builds the site in this private repository. A repository-scoped deploy key publishes the generated files to mrgrumpypug/grumpypug-pages. GitHub Pages serves the main branch of that repository at https://grumpypug.dev. IndexNow submissions are disabled. Run `npm run test:publishing` to exercise feed conversion, deduplication, publishing modes and URL selection locally.
