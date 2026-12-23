import http from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
// Prefer the assembled bundle so local previews match what Vercel serves.
const DIST_DIR = path.join(ROOT, "dist");
const PUBLIC_DIR = existsSync(path.join(DIST_DIR, "index.html")) ? DIST_DIR : path.join(ROOT, "public");
const PORT = Number(process.env.PORT ?? 3009);

const ROUTES = {
  "/api/snapshot": "./api/snapshot.js",
  "/api/feed": "./api/feed.js",
  "/api/record": "./api/record.js",
  "/api/verify": "./api/verify.js",
  "/api/telemetry": "./api/telemetry.js",
  "/api/admin": "./api/admin.js",
  "/api/ingest": "./api/ingest.js",
  "/api/authority": "./api/authority.js",
  "/api/anomalies": "./api/anomalies.js",
  "/api/anomaly-feed": "./api/anomaly-feed.js",
  "/api/office-feed": "./api/office-feed.js",
  "/api/offices": "./api/offices.js",
  "/api/dossier": "./api/dossier.js",
  "/api/handlers": "./api/handlers.js",
  "/api/georgia": "./api/georgia.js",
  "/api/georgia-finance": "./api/georgia-finance.js",
  "/api/georgia-undercover": "./api/georgia-undercover.js",
  "/api/georgia-consumer": "./api/georgia-consumer.js",
  "/api/state-undercover": "./api/state-undercover.js",
  "/api/whitehouse-records": "./api/whitehouse-records.js",
  "/api/atl-security": "./api/atl-security.js",
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
};

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);

  if (ROUTES[url.pathname]) {
    try {
      const module = await import(ROUTES[url.pathname]);
      await module.default(request, response);
    } catch (error) {
      console.error(`[api] ${url.pathname} failed`, error);
      if (!response.headersSent) {
        response.statusCode = 500;
        response.setHeader("Content-Type", "application/json");
        response.end(JSON.stringify({ error: "INTERNAL_ERROR", detail: String(error?.message ?? error) }));
      }
    }
    return;
  }

  const relative = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
  const filePath = path.join(PUBLIC_DIR, relative);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    response.statusCode = 403;
    return response.end("Forbidden");
  }

  try {
    const info = await stat(filePath);
    if (!info.isFile()) throw new Error("not a file");
    response.statusCode = 200;
    response.setHeader("Content-Type", MIME[path.extname(filePath)] ?? "application/octet-stream");
    response.setHeader("Cache-Control", "no-store");
    createReadStream(filePath).pipe(response);
  } catch {
    response.statusCode = 404;
    response.setHeader("Content-Type", "text/plain; charset=utf-8");
    response.end("Not found");
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Omega Integrity Desk listening on http://0.0.0.0:${PORT} (serving ${path.basename(PUBLIC_DIR)}/)`);
});
