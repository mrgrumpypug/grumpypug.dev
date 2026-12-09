import yaml from "js-yaml";

export function parseDocument(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!match) return { frontmatter: {}, body: text };
  return {
    frontmatter: yaml.load(match[1], { schema: yaml.JSON_SCHEMA }) || {},
    body: text.slice(match[0].length).trimStart(),
  };
}
export function serializeDocument(frontmatter, body) {
  return (
    "---\n" +
    yaml.dump(frontmatter, { lineWidth: -1, noRefs: true }) +
    "---\n\n" +
    body.trim() +
    "\n"
  );
}
export function contentSlug(filename) {
  return filename.replace(/\.mdx?$/, "").replace(/\/index$/, "");
}
