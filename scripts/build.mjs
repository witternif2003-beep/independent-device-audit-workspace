import { cp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const FRAGMENTS = path.join(PUBLIC, "src");
const TARGET = path.join(ROOT, "dist");
const SNAPSHOT = path.join(ROOT, "data", "kev-snapshot.json");

// The document, the client and the live stylesheet are authored as ordered
// fragments so each view can be reviewed on its own; the deployable bundle is
// their concatenation.
const BUNDLES = [
  {
    output: "index.html",
    head: path.join(PUBLIC, "index.html"),
    parts: ["index-2.html", "index-2b.html", "index-2c.html", "index-2d.html", "index-2e.html", "index-3-treasury.html", "index-4-undercover.html", "index-5-consumer.html", "index-6-whitehouse.html", "index-7-atl.html", "index-3.html"],
  },
  {
    output: "app.js",
    head: null,
    parts: ["app-1.js", "app-1b.js", "app-2.js", "app-3.js", "app-4.js", "app-5.js", "app-6.js", "app-7.js", "app-8.js", "app-9.js", "app-10.js", "app-11.js", "app-12.js", "app-13.js", "app-14.js", "app-15.js", "app-16.js", "app-17.js", "app-18.js", "app-19.js", "app-20.js", "app-21.js", "app-22.js", "app-23.js", "app-24.js", "app-25-atl-live.js"],
  },
  {
    output: "live.css",
    head: path.join(PUBLIC, "live.css"),
    parts: ["live-2.css", "live-3.css", "live-4.css", "live-5.css", "live-6.css", "live-7.css", "live-8.css", "live-9.css"],
  },
];

// Refresh the authority catalog at build time so the deployed bundle carries a
// current CISA KEV snapshot. `lib/omega/kev.mjs` imports this file statically,
// so it must exist before the functions are bundled — a committed seed
// guarantees that even when the feed is unreachable.
async function refreshCatalog() {
  const exists = await stat(SNAPSHOT).then(
    () => true,
    () => false,
  );
  try {
    const { execFile } = await import("node:child_process");
    await new Promise((resolve, reject) => {
      const child = execFile(
        process.execPath,
        [path.join(ROOT, "scripts", "refresh-catalog.mjs")],
        { timeout: 30000 },
        (error, stdout) => (error ? reject(error) : resolve(stdout)),
      );
      child.stdout?.pipe(process.stdout);
    });
  } catch (error) {
    const detail = String(error?.message ?? error);
    if (!exists) throw new Error(`Catalog refresh failed and no seed is committed: ${detail}`);
    console.warn(`Catalog refresh skipped, keeping the committed seed (${detail}).`);
  }
}

async function assemble({ output, head, parts }) {
  const missing = [];
  for (const name of parts) {
    const exists = await stat(path.join(FRAGMENTS, name)).then(
      () => true,
      () => false,
    );
    if (!exists) missing.push(name);
  }
  // The repository carries the fragment set; a working tree that only holds the
  // assembled bundle keeps it rather than writing a partial document.
  if (missing.length) {
    console.log(`Skipped ${output}: fragments missing (${missing.join(", ")}); keeping the checked-in file.`);
    return;
  }
  const chunks = [];
  if (head) chunks.push(await readFile(head, "utf8"));
  for (const name of parts) chunks.push(await readFile(path.join(FRAGMENTS, name), "utf8"));
  if (output === "live.css") {
    // The undercover tab (09) reuses the treasury tab's scoped stylesheet under
    // its own scope, then adds its readability and motion rules.
    const treasury = chunks.pop();
    chunks.push(treasury);
    chunks.push(
      treasury
        .replaceAll("#view-treasury", "#view-undercover")
        .replaceAll('[data-view="treasury"]', '[data-view="undercover"]'),
    );
    chunks.push(await readFile(path.join(FRAGMENTS, "live-11.css"), "utf8"));
    chunks.push(
      treasury
        .replaceAll("#view-treasury", "#view-consumer")
        .replaceAll('[data-view="treasury"]', '[data-view="consumer"]'),
    );
    chunks.push(await readFile(path.join(FRAGMENTS, "live-12.css"), "utf8"));
    // Tab 11 reuses the treasury base styles under its own scope, then adds
    // the public-record ledger rules.
    chunks.push(
      treasury
        .replaceAll("#view-treasury", "#view-whitehouse")
        .replaceAll('[data-view="treasury"]', '[data-view="whitehouse"]'),
    );
    chunks.push(await readFile(path.join(FRAGMENTS, "live-13.css"), "utf8"));
    // Tab 12 (FBI indicators) reuses the treasury base styles under its
    // own scope, then adds the ATL dossier and evidence-audit rules.
    chunks.push(
      treasury
        .replaceAll("#view-treasury", "#view-atl")
        .replaceAll('[data-view="treasury"]', '[data-view="atl"]'),
    );
    chunks.push(await readFile(path.join(FRAGMENTS, "live-14.css"), "utf8"));
    chunks.push(await readFile(path.join(FRAGMENTS, "live-15-atl.css"), "utf8"));
  }
  await writeFile(path.join(TARGET, output), chunks.join(""));
  console.log(`Assembled ${output} from ${parts.length} fragment(s)${head ? " plus its head" : ""}.`);
}

await refreshCatalog();
await rm(TARGET, { recursive: true, force: true });
await mkdir(TARGET, { recursive: true });
await cp(PUBLIC, TARGET, { recursive: true });
for (const bundle of BUNDLES) await assemble(bundle);
await rm(path.join(TARGET, "src"), { recursive: true, force: true });
console.log(`Built the deployable bundle in dist/ (${new Date().toISOString()}).`);
