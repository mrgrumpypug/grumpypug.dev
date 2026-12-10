import type { CollectionEntry } from "astro:content";

export function wikiFolder(entry: CollectionEntry<"wiki">) {
  const relative = entry.filePath?.split("/content/wiki/").pop() || entry.id + ".md";
  return relative.split("/").slice(0, -1).slice(0, 2).join("/");
}
