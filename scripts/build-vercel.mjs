import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(ROOT, "dist");

await build({
  configFile: false,
  root: path.join(ROOT, "public"),
  publicDir: false,
  logLevel: "info",
  build: {
    outDir: OUTPUT,
    emptyOutDir: true,
    rollupOptions: {
      input: [
        path.join(ROOT, "public", "index.html"),
        path.join(ROOT, "public", "research-plan.html")
      ]
    }
  }
});

await mkdir(OUTPUT, { recursive: true });
for (const file of ["schema.json", "standards-profile.schema.json"]) {
  await copyFile(path.join(ROOT, "public", file), path.join(OUTPUT, file));
}

console.log("Read-only Vercel assets built. API endpoints remain empty/read-only.");
