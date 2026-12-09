import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
const cli = fileURLToPath(
  new URL("../node_modules/astro/astro.js", import.meta.url),
);
const dev = spawn(process.execPath, [cli, "dev", "--host", "127.0.0.1"], {
  stdio: "inherit",
  env: { ...process.env, GRUMPYPUG_LOCAL_CMS: "1" },
});
for (const event of ["SIGINT", "SIGTERM"])
  process.on(event, () => dev.kill(event));
dev.on("exit", (code) => {
  process.exitCode = code ?? 0;
});
