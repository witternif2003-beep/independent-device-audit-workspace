import { snapshot, currentSeq, rejectCodeFor, TICK_MS } from "../lib/omega/ledger.mjs";
import { sendJson } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

const PROBE_FOR = {
  UNAUTHORIZED_SOURCE: "SIGNATURE_FORGERY",
  SCHEMA_VALIDATION_FAILED: "SCHEMA_MUTATION",
  FEC_DECODE_FAILURE: "CHANNEL_BURST",
};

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
  let last = currentSeq();

  const finish = () => {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    try { response.end(); } catch { /* socket already gone */ }
  };

  try {
    const initial = await snapshot();
    write("snapshot", initial);
  } catch (error) {
    write("error", { error: "SNAPSHOT_FAILED", detail: String(error?.message ?? error) });
    return finish();
  }

  const timer = setInterval(async () => {
    if (closed) return;
    try {
      const now = Date.now();
      const seq = currentSeq(now);
      if (seq > last) {
        if (seq - last > 4) {
          last = seq;
          write("snapshot", await snapshot(now));
        } else {
          const next = last + 1;
          const code = rejectCodeFor(next);
          if (code) {
            write("quarantine", { seq: next, code, probe: PROBE_FOR[code], at: new Date(next * TICK_MS).toISOString() });
          } else {
            const current = await snapshot(now);
            const record = current.records.find((r) => r.seq === next);
            if (record) {
              write("update", {
                record,
                ledger: current.ledger,
                integrity: current.integrity,
                metrics: current.metrics,
              });
            }
          }
          last = seq;
        }
      }
      response.write(": keep-alive\n\n");
    } catch (error) {
      write("error", { error: "STREAM_TICK_FAILED", detail: String(error?.message ?? error) });
    }
  }, 700);

  request.on("close", finish);
  request.on("error", finish);
  setTimeout(finish, 52000);
}
