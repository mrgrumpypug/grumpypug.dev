import { getCollection, render } from "astro:content";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import sanitize from "sanitize-html";
import { names } from "../content/config";
import { path, projectHref } from "../site";

const xml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export async function getStaticPaths() {
  const origin = import.meta.env.SITE || "https://grumpypug.dev";
  const absolute = (route: string) => new URL(path(route), origin).href;
  const container = await AstroContainer.create();
  const documents = [];
  function add(name: string, body: string, type = "text/plain") {
    documents.push({ params: { document: name }, props: { body, type } });
  }
  const entries = (
    await Promise.all(names.map((name) => getCollection(name)))
  ).flat();
  const rows = [];
  for (const entry of entries) {
    const { id, collection, data } = entry;
    const slug = collection + "/" + id;
    const url = collection === "projects"
      ? new URL(projectHref(id, data.destination), origin).href
      : absolute("/" + slug + "/");
    const raw = absolute("/" + slug + ".md");
    const markdown =
      "# " +
      data.title +
      "\n\n" +
      (data.tldr || data.description) +
      "\n\n" +
      (entry.body || "").trim() +
      "\n";
    add(slug + ".md", markdown, "text/markdown");
    const { Content } = await render(entry);
    const rendered = await container.renderToString(Content);
    const html = sanitize(rendered, {
      allowedTags: [...sanitize.defaults.allowedTags, "img"],
      allowedAttributes: {
        a: ["href", "title"],
        img: ["src", "alt", "title"],
        code: ["class"],
      },
      transformTags: Object.fromEntries(
        [
          ["a", "href"],
          ["img", "src"],
        ].map(([tag, attr]) => [
          tag,
          (tagName, attribs) => {
            if (attribs[attr]) {
              const ref = attribs[attr];
              try {
                attribs[attr] = new URL(ref, url).href;
              } catch {
                delete attribs[attr];
              }
            }
            return { tagName, attribs };
          },
        ]),
      ),
    });
    rows.push({
      collection,
      id: slug,
      url,
      raw,
      markdown,
      html: html || "<p>" + xml(data.description) + "</p>",
      data,
    });
  }
  const stamp = (row) =>
    (row.data.updatedDate || row.data.updated || row.data.date)?.getTime() || 0;
  rows.sort((a, b) => stamp(b) - stamp(a) || a.id.localeCompare(b.id));
  const index = names.map(
    (name) =>
      "## " +
      name[0].toUpperCase() +
      name.slice(1) +
      "\n\n" +
      rows
        .filter((r) => r.collection === name)
        .map(
          (r) =>
            "- [" + r.data.title + "](" + r.raw + "): " + r.data.description,
        )
        .join("\n"),
  );
  add(
    "llms.txt",
    "# grumpypug.dev\n\n> Engineering projects, technical notes, build logs, and research.\n\n" +
      index.join("\n\n") +
      "\n",
  );
  add(
    "llms-full.txt",
    rows.map((r) => r.markdown.trimEnd()).join("\n\n---\n\n") + "\n",
  );
  for (const collection of [null, ...names]) {
    const name = collection ? collection + "/rss.xml" : "rss.xml";
    const title = collection
      ? "grumpypug.dev · " + collection
      : "grumpypug.dev";
    const items = rows
      .filter((r) => !collection || r.collection === collection)
      .map(({ data, url, id, html }) => {
        const date = data.date || data.updatedDate || data.updated;
        return (
          "<item><title>" +
          xml(data.title) +
          "</title><link>" +
          xml(url) +
          '</link><guid isPermaLink="false">' +
          xml(absolute("/" + id + "/")) +
          "</guid>" +
          (date ? "<pubDate>" + date.toUTCString() + "</pubDate>" : "") +
          "<description>" +
          xml(data.description) +
          "</description><content:encoded>" +
          xml(html) +
          "</content:encoded></item>"
        );
      })
      .join("\n");
    add(
      name,
      '<?xml version="1.0" encoding="UTF-8"?>\n<?xml-stylesheet type="text/xsl" href="' +
        xml(path("/rss-style.xsl")) +
        '"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>' +
        xml(title) +
        "</title><link>" +
        xml(absolute(collection ? "/" + collection + "/" : "/")) +
        '</link><description>Engineering notebook</description><atom:link rel="self" type="application/rss+xml" href="' +
        xml(absolute("/" + name)) +
        '"/>' +
        items +
        "</channel></rss>",
      "application/rss+xml",
    );
  }
  add(
    "feed.json",
    JSON.stringify({
      version: "https://jsonfeed.org/version/1.1",
      title: "grumpypug.dev",
      home_page_url: absolute("/"),
      feed_url: absolute("/feed.json"),
      items: rows.map(({ id, data, url, html }) => ({
        id: absolute("/" + id + "/"),
        url,
        external_url: data.sourceUrl,
        title: data.title,
        summary: data.description,
        content_html: html,
        date_published: data.date?.toISOString(),
        date_modified: (data.updatedDate || data.updated)?.toISOString(),
        tags: data.tags,
      })),
    }),
    "application/feed+json",
  );
  return documents;
}
export function GET({ props }) {
  return new Response(props.body, {
    headers: { "Content-Type": props.type + "; charset=utf-8" },
  });
}
