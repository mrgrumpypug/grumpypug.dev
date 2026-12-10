import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

const colors = {
  canvas: "#111110",
  ink: "#EBEAE4",
  muted: "#8E8D86",
  rule: "#2A2A27",
  accent: "#D95D39",
};
const size = { width: 1200, height: 630 };
const box = (style, children) => ({
  type: "div",
  props: { style: { display: "flex", ...style }, children },
});

function card({ title, collection }, emblem) {
  const titleSize = title.length <= 55 ? 78 : title.length <= 110 ? 63 : 50;
  const label = collection
    ? collection[0].toUpperCase() + collection.slice(1)
    : "Notebook";
  return box(
    {
      ...size,
      boxSizing: "border-box",
      padding: "50px 64px 42px",
      flexDirection: "column",
      backgroundColor: colors.canvas,
      color: colors.ink,
      fontFamily: "Plex Sans",
      fontWeight: 600,
    },
    [
      box({ justifyContent: "space-between", alignItems: "center" }, [
        box({ alignItems: "center", gap: 12 }, [
          { type: "img", props: { src: emblem, width: 62, height: 62 } },
          box({ fontSize: 36, letterSpacing: "-1.98px" }, "grumpypug"),
        ]),
        box(
          {
            border: "1px solid " + colors.rule,
            borderRadius: 5,
            padding: "6px 13px",
            fontFamily: "Plex Mono",
            fontWeight: 400,
            fontSize: 21,
            color: colors.ink,
          },
          label,
        ),
      ]),
      box({ flex: 1, alignItems: "center" }, [
        box(
          {
            fontSize: titleSize,
            letterSpacing: "-0.045em",
            lineHeight: 1.08,
            maxHeight: 330,
            overflow: "hidden",
            wordBreak: "break-word",
            maxWidth: "100%",
          },
          title,
        ),
      ]),
      box(
        {
          alignItems: "center",
          gap: 15,
          paddingTop: 16,
          borderTop: "1px solid " + colors.rule,
        },
        [
          box({ width: 30, height: 3, backgroundColor: colors.accent }, null),
          box(
            {
              color: colors.muted,
              fontFamily: "Plex Mono",
              fontWeight: 400,
              fontSize: 20,
            },
            "grumpypug.dev",
          ),
        ],
      ),
    ],
  );
}

export async function generateOg(pages, outDir) {
  // Build-only TTFs contain the same glyphs as the site's OFL-licensed Plex WOFF2s.
  const [sans, mono, mark] = await Promise.all([
    readFile(new URL("./fonts/plex-sans-semibold.ttf", import.meta.url)),
    readFile(new URL("./fonts/plex-mono.ttf", import.meta.url)),
    readFile(new URL("../src/assets/pug-mark.svg", import.meta.url), "utf8"),
  ]);
  const emblem =
    "data:image/svg+xml;base64," +
    Buffer.from(mark.replaceAll("currentColor", colors.ink)).toString("base64");
  const fonts = [
    { name: "Plex Sans", data: sans, weight: 600, style: "normal" },
    { name: "Plex Mono", data: mono, weight: 400, style: "normal" },
  ];
  for (const page of pages) {
    const segments = page.path.split("/").filter(Boolean);
    if (segments.some((s) => s === "." || s === ".." || s.includes("\\")))
      throw Error("Invalid OG path: " + page.path);
    const dir = path.join(outDir, "og", ...segments);
    const svg = await satori(card(page, emblem), { ...size, fonts });
    const png = new Resvg(svg, { font: { loadSystemFonts: false } })
      .render()
      .asPng();
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "card.png"), png);
  }
}
