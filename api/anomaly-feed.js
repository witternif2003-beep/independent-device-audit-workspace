import { anomalies } from "../lib/omega/anomalies.mjs";
import { TICK_MS } from "../lib/omega/ledger.mjs";
import { sendJson } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/* The source only changes when CISA publishes a catalog or FIRST refreshes
 * EPSS. The stream therefore emits a full snapshot on connect, a cheap
 * `check` event every tick with the current fingerprint, and a new snapshot
 * only when that fingerprint changes. It never invents motion. */
const tickEvent = (payload) => ({
  seq: payload.seq,
  checked_at: new Date().toISOString(),
  fingerprint: payload.fingerprint,
  summary: payload.summary,
  source: {
    catalog_version: payload.source.catalog_version,
    catalog_released: payload.source.catalog_released,
    epss_ok: payload.source.epss.ok,
    epss_scored: payload.source.epss.scored,
  },
});

export default async function handler(request, response) {
  if (request.method !== "GET") return sendJson(response, 405, { error: "METHOD_NOT_ALLOWED" });

  response.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
    "X-Content-Type-Options": "nosniff",
  });

  const write = (event, data) => response.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  let closed = false;
  let fingerprint = null;
  let timer = null;

  const finish = () => {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    try { response.end(); } catch { /* socket already gone */ }
  };

  try {
    const payload = await anomalies();
    fingerprint = payload.fingerprint;
    write("snapshot", payload);
    write("check", tickEvent(payload));
  } catch (error) {
    write("error", { error: "ANOMALIES_FAILED", detail: String(error?.message ?? error) });
    return finish();
  }

  timer = setInterval(async () => {
    if (closed) return;
    try {
      const payload = await anomalies();
      if (payload.fingerprint !== fingerprint) {
        fingerprint = payload.fingerprint;
        write("snapshot", payload);
      }
      write("check", tickEvent(payload));
      response.write(": keep-alive\n\n");
    } catch (error) {
      write("error", { error: "ANOMALY_CHECK_FAILED", detail: String(error?.message ?? error) });
    }
  }, TICK_MS);

  request.on("close", finish);
  request.on("error", finish);
  setTimeout(finish, 52000);
}
