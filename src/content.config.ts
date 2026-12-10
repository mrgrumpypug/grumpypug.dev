import { defineCollection } from "astro:content";
import { glob, type Loader } from "astro/loaders";
import { schemas, type Collection } from "./content/config";

// Keep drafts out of every public surface, including direct routes, feeds and raw mirrors.
function publishedFiles(name: Collection): Loader {
  const files = glob({
    pattern: "**/*.{md,mdx}",
    base: "./src/content/" + name,
  });
  return {
    name: "published-" + name,
    async load(context) {
      const store = context.store;
      for (const entry of store.values())
        if (entry.data.draft) store.delete(entry.id);
      await files.load({
        ...context,
        store: {
          ...store,
          set(entry) {
            if (entry.data.draft) {
              store.delete(entry.id);
              return false;
            }
            return store.set(entry);
          },
        },
      });
    },
  };
}

export const collections = {
  projects: defineCollection({
    loader: publishedFiles("projects"),
    schema: schemas.projects,
  }),
  wiki: defineCollection({
    loader: publishedFiles("wiki"),
    schema: schemas.wiki,
  }),
  log: defineCollection({ loader: publishedFiles("log"), schema: schemas.log }),
  research: defineCollection({
    loader: publishedFiles("research"),
    schema: schemas.research,
  }),
};
