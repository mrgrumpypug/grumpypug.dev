import { readFile, readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const root = "src/assets/media";
export async function getStaticPaths() {
  if (!import.meta.env.DEV) return [];
  const files = [];
  async function visit(dir: string) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const filename = join(dir, entry.name);
      if (entry.isDirectory()) await visit(filename);
      if (entry.isFile())
        files.push({
          params: { file: relative(root, filename).split(sep).join("/") },
          props: { filename },
        });
    }
  }
  await visit(root);
  return files;
}
export async function GET({ props }) {
  return new Response(new Uint8Array(await readFile(props.filename)));
}
