import mdx from "@astrojs/mdx";
import { defineConfig } from "astro/config";

// Markdown authors can paste an external URL without repeating rel attributes.
function externalLinks() {
  return function visit(node) {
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

const isCms = process.env.ASTRO_CMS === "true" && process.argv.includes("dev");
if (isCms) {
  const hostFlags = process.argv.flatMap((arg, index) => {
    if (arg === "--host") return [process.argv[index + 1] || ""];
    if (arg.startsWith("--host=")) return [arg.slice(7)];
    return [];
  });
  if (hostFlags.some((host) => host !== "127.0.0.1")) {
    throw new Error("The local CMS requires the loopback host 127.0.0.1.");
  }
}
const editorIntegrations = isCms ? [
  (await import("@astrojs/react")).default(),
  (await import("@keystatic/astro")).default(),
] : [];
export default defineConfig({
  output: "static",
  integrations: [mdx(), ...editorIntegrations],
  ...(isCms ? {adapter:(await import("@astrojs/node")).default({mode:"standalone"}),server:{host:"127.0.0.1"}} : {}),
  markdown: { rehypePlugins: [externalLinks] },
  site: "https://grumpypug.dev",
  trailingSlash: isCms ? "ignore" : "always",
  devToolbar: { enabled: false },
  build: { inlineStylesheets: "never" },
  vite: { ...(isCms ? {optimizeDeps:{exclude:["@keystatic/astro/api"]},ssr:{noExternal:["@keystatic/astro"]}} : {}), resolve: { dedupe: ["react", "react-dom"] } },
});
