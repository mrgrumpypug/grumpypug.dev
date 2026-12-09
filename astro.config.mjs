import mdx from "@astrojs/mdx";
import { defineConfig } from "astro/config";

// Markdown authors can paste an external URL without repeating rel attributes.
function externalLinks() {
  return function visit(node) {
    const base = (process.env.BASE_PATH || "").replace(/\/$/,"");
    for (const attr of ["href","src"]) {
      const value = node.properties?.[attr];
      if (base && typeof value === "string" && /^\/(?!\/)/.test(value)) node.properties[attr] = base + value;
    }
    if (
      node.tagName === "a" &&
      /^(?:https?:)?\/\//i.test(node.properties?.href || "")
    ) {
      node.properties.rel = [
        ...new Set([...(node.properties.rel || []), "noopener", "noreferrer"]),
      ];
    }
    node.children?.forEach(visit);
  };
}

const localEditor = process.argv.includes("dev") && process.argv.includes("127.0.0.1") && process.env.GRUMPYPUG_LOCAL_CMS === "1";
const editorIntegrations = localEditor ? [
  (await import("@astrojs/react")).default(),
  (await import("@keystatic/astro")).default(),
] : [];
export default defineConfig({
  output: "static",
  integrations: [mdx(), ...editorIntegrations],
  ...(localEditor ? {adapter:(await import("@astrojs/node")).default({mode:"standalone"}),server:{host:"127.0.0.1"}} : {}),
  markdown: { rehypePlugins: [externalLinks] },
  site: process.env.SITE_URL || "https://grumpypug.dev",
  base: process.env.BASE_PATH || "/",
  trailingSlash: localEditor ? "ignore" : "always",
  devToolbar: { enabled: false },
  build: { inlineStylesheets: "never" },
  vite: { ...(localEditor ? {optimizeDeps:{exclude:["@keystatic/astro/api"]},ssr:{noExternal:["@keystatic/astro"]}} : {}), resolve: { dedupe: ["react", "react-dom"] } },
});
