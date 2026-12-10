import { lookup } from "node:dns";
import { isIP } from "node:net";
import { Agent, fetch } from "undici";
import ipaddr from "ipaddr.js";
import Parser from "rss-parser";
import sanitize from "sanitize-html";
import Turndown from "turndown";
import { parseDocument } from "./content-io.mjs";

const publicIp = (address) => ipaddr.process(address).range() === "unicast";
const dispatcher = new Agent({
  connect: {
    lookup(host, options, callback) {
      lookup(
        host,
        { all: true, verbatim: true, family: options.family || 0 },
        (err, addresses) => {
          if (err) return callback(err);
          if (!addresses.length || addresses.some((a) => !publicIp(a.address)))
            return callback(Error("Source must resolve to a public address"));
          if (options.all) return callback(null, addresses);
          callback(null, addresses[0].address, addresses[0].family);
        },
      );
    },
  },
});
function webUrl(value, base) {
  const url = new URL(value, base);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw Error("Expected an HTTP(S) source URL");
  return url.href;
}
async function download(source) {
  let url = webUrl(source);
  const signal = AbortSignal.timeout(20000);
  for (let n = 0; n < 6; n++) {
    const host = new URL(url).hostname.replace(/^\[|\]$/g, "");
    if (isIP(host) && !publicIp(host)) throw Error("Source must be public");
    const res = await fetch(url, { dispatcher, signal, redirect: "manual" });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      await res.body?.cancel();
      if (!res.headers.get("location"))
        throw Error("Redirect missing Location");
      url = webUrl(res.headers.get("location"), url);
      continue;
    }
    if (!res.ok) {
      await res.body?.cancel();
      throw Error("Source returned HTTP " + res.status);
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of res.body) {
      size += chunk.length;
      if (size > 4 * 1024 * 1024) throw Error("Source exceeds 4 MiB");
      chunks.push(chunk);
    }
    return { text: Buffer.concat(chunks).toString("utf8"), url };
  }
  throw Error("Too many redirects");
}
const converter = new Turndown({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
});
function cleaned(html, base) {
  const safe = sanitize(String(html || ""), {
    allowedTags: [
      "p",
      "br",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "ul",
      "ol",
      "li",
      "pre",
      "code",
      "strong",
      "em",
      "a",
      "blockquote",
      "hr",
    ],
    allowedAttributes: { a: ["href"] },
    allowedSchemes: ["http", "https"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, attrs) => {
        try {
          return { tagName, attribs: { href: webUrl(attrs.href, base) } };
        } catch {
          return { tagName: "span", attribs: {} };
        }
      },
    },
  });
  // Escape literal HTML left as text in the source before Markdown is rendered again.
  return converter
    .turndown(safe)
    .replace(/<(\/?[A-Za-z!])/g, "&lt;$1")
    .trim();
}
function plain(html) {
  return converter
    .turndown(
      sanitize(String(html || ""), { allowedTags: [], allowedAttributes: {} }),
    )
    .replace(/\s+/g, " ")
    .trim();
}
export async function feedItems(xml, url) {
  const feed = await new Parser().parseString(xml);
  return feed.items
    .filter((i) => i.link)
    .map((i) => {
      const sourceUrl = webUrl(i.link, url);
      const title = plain(i.title) || sourceUrl;
      const body =
        cleaned(
          i["content:encoded"] || i.content || i.summary || i.contentSnippet,
          sourceUrl,
        ) || title;
      return {
        frontmatter: {
          title,
          description: (
            plain(i.contentSnippet || i.summary || body) || title
          ).slice(0, 320),
          sourceUrl,
          canonicalUrl: sourceUrl,
          sourceGuid: String(i.guid || i.id || sourceUrl),
          ...(i.isoDate ? { date: i.isoDate.slice(0, 10) } : {}),
        },
        body,
      };
    });
}
export async function importSource(kind, source) {
  if (kind === "markdown") return [parseDocument(source)];
  if (kind === "bibtex") {
    const { Cite } = await import("@citation-js/core");
    await import("@citation-js/plugin-bibtex");
    return new Cite(source).data.map((i) => {
      const canonical = i.URL || (i.DOI && "https://doi.org/" + i.DOI);
      return {
        frontmatter: {
          title: i.title,
          description: i.abstract || i.title,
          authors: i.author?.map(
            (a) => a.literal || [a.given, a.family].filter(Boolean).join(" "),
          ),
          year: i.issued?.["date-parts"]?.[0]?.[0],
          venue: i["container-title"] || i.publisher,
          doi: i.DOI,
          ...(canonical
            ? { sourceUrl: webUrl(canonical), canonicalUrl: webUrl(canonical) }
            : {}),
        },
        body: i.abstract || "",
      };
    });
  }
  const { text, url } = await download(source);
  if (kind === "rss") return feedItems(text, url);
  const { parse } = await import("parse5");
  const dom = parse(text);
  let title, canonical, article, main, body;
  function walk(n) {
    const attrs = Object.fromEntries(
      (n.attrs || []).map((x) => [x.name, x.value]),
    );
    if (n.tagName === "title")
      title = n.childNodes?.map((x) => x.value || "").join("");
    if (
      n.tagName === "link" &&
      attrs.rel?.toLowerCase().split(/\s+/).includes("canonical") &&
      attrs.href
    )
      canonical = webUrl(attrs.href, url);
    if (n.tagName === "article") article ||= n;
    if (n.tagName === "main") main ||= n;
    if (n.tagName === "body") body = n;
    n.childNodes?.forEach(walk);
  }
  walk(dom);
  const { serialize } = await import("parse5");
  const markdown = cleaned(serialize(article || main || body || dom), url);
  return [
    {
      frontmatter: {
        title: title || url,
        description: plain(markdown).slice(0, 320),
        sourceUrl: url,
        canonicalUrl: canonical || url,
      },
      body: markdown,
    },
  ];
}
