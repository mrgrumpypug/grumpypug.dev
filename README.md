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

The private source repository builds and checks the static site. Pull requests run the build checks. Pushes to `main` and manual runs on `main` also sync the contents of `dist/` to `mrgrumpypug/grumpypug-pages` on `main`. That public repository serves its root through GitHub Pages at https://grumpypug.dev.

Set `PAGES_PUBLISH_TOKEN` as an Actions repository secret here. Use a fine-grained GitHub personal access token limited to `mrgrumpypug/grumpypug-pages` with **Contents: Read and write**. The private repository's default `GITHUB_TOKEN` is scoped to the source repository and cannot publish across repositories. After adding or rotating the secret, run **Build and publish the static site** on `main` from the Actions tab. The workflow keeps search indexing disabled.

## Companion tools

[mcp-server/README.md](mcp-server/README.md) contains Linux unit-test and stdio server commands. [desktop-tauri/README.md](desktop-tauri/README.md) describes the two-window Windows scaffold. The site has no dependency on either service at runtime.

## Editors and publishing

To edit the Markdown collections locally, run `npm run cms` and open `http://127.0.0.1:4321/keystatic/`. The local editor and its write API are included only in that development command. Uploaded media appear under `/media/` when linked from a published page.

The Astro loader and MCP publisher share the Zod definitions in `src/content/config.ts`. Preserve existing slugs when editing. New content can include a two-sentence `tldr`, tags, source and canonical URLs. The publisher setup is in [mcp/grumpypug-mcp/README.md](mcp/grumpypug-mcp/README.md). Editorial instructions are in [skills/grumpypug-publisher/SKILL.md](skills/grumpypug-publisher/SKILL.md).

## Feeds and discovery

The site publishes full-content RSS at `/rss.xml` and under each collection, JSON Feed at `/feed.json`, and machine-readable Markdown at `/llms.txt`, `/llms-full.txt` and `/<collection>/<slug>.md`. The preview build emits page-specific JSON-LD and sharing cards. It sets `noindex, nofollow` on HTML, blocks general crawlers and lets Googlebot and Bingbot read HTML to see that directive, and omits the sitemaps and IndexNow verification file. Search indexing requires explicit opt-in via the build environment variable `ENABLE_SEARCH_INDEXING=true`.

Add approved RSS or Atom sources to the `feeds` array in `feeds.config.json`. Each item accepts a URL string or an object with `url`, `collection` (log or wiki), and optional frontmatter `defaults`. For example, an entry can use `{"url":"https://example.org/releases.atom","collection":"wiki","defaults":{"tags":["Releases"]}}`. The checked-in list starts empty. Run `npm run ingest` to prepare local entries. The scheduled GitHub workflow carries entries forward in a draft PR and deduplicates by source identifier or URL. Enable **Allow GitHub Actions to create and approve pull requests** in the repository's Actions settings so it can open the draft.

Run `npm run test:publishing` to exercise feed conversion, deduplication, publishing modes and URL selection locally.

## Site languages

The production build renders English, Czech, French, German, Simplified Chinese and Traditional Chinese from the English pages and the catalogs in `translations/`. Run `npm run build` and `npm run preview` to test the locale URLs locally. Missing catalog entries fall back to their English text. Downloads, feeds, code examples and the interactive Overlay Lab remain in their original language.

After building, run `node scripts/localize.mjs --segments` to list English source text. Edit the values in `translations/*.json` by hand. Keep each English key intact and review the result on its page. Titles also appear in navigation, search results and reading lists.

## Language preference

An explicit language in the URL takes precedence. On an unlocalized URL, the browser checks for a saved choice, then tries its ordered language list and falls back to English. No location lookup is involved.

“Remember across sites” saves the current language and subsequent picker choices in the Secure, SameSite=Lax cookie `gp_language` for 180 days. Production uses `Domain=grumpypug.dev` and `Path=/`, so all subdomains receive the code. Keep it limited to public language codes. Never use it to identify or authenticate visitors. Unchecking the box clears the cookie. “Use browser language” also removes the language from the current URL. Preview hosts use a host-only cookie.

Run `node --test scripts/locale.test.mjs` after changing the picker. Keep `locale-match.mjs` and `language-preference.mjs` in sync between the main site and Genie3D.

### Copy review

The site uses checked-in text. No translation API, plugin or service key is needed. Write complete phrases for the intended reader. Preserve names, numbers, safety warnings and placeholders such as `{name}`. Run `npm run check:translations` to check catalog consistency and placeholders. Review the rendered pages for meaning and layout before release.

| Context | Czech | German | Simplified Chinese | Traditional Chinese |
| --- | --- | --- | --- | --- |
| Object someone creates | 3D model | 3D-Modell | 3D 模型 | 3D 模型 |
| Geometry made of vertices and faces | polygonová síť | Mesh or Polygonnetz | 多边形网格 | 多邊形網格 |
| Grid under the object | mřížka | Bodenraster | 地面网格 | 地面格線 |

Use polite plural instructions in Czech and informal singular *du* in German. Write each Chinese variant for its readers, including local software terms. Keep product walkthroughs concrete. Use precise geometry terms when the underlying representation matters.
