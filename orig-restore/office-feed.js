import { mesh } from "../lib/omega/offices.mjs";
import { currentSeq, TICK_MS } from "../lib/omega/ledger.mjs";
import { sendJson } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/* One mesh snapshot on connect, then one per 3s tick. Compact tick: the stream
 * carries what the grid needs; /api/offices serves the full sealed packet for
 * the detail panel. */
const project = (meshState) => ({
  generated_at: meshState.generated_at,
  seq: meshState.transport.seq,
  tick_ms: meshState.transport.tick_ms,
  profile_basis: meshState.profile_basis,
  authority: meshState.authority,
  transport: meshState.transport,
  rollup: meshState.rollup,
  quarantine: meshState.quarantine,
  nodes: meshState.nodes.map((node) => [
    node.office_id,
    node.station,
    node.region,
    node.state,
    node.packet.cve_id,
    node.disposition ? node.disposition.status : null,
    node.score,
    node.band,
    node.disposition ? node.disposition.epss : null,
    node.disposition ? node.disposition.declared_exposure : null,
    node.checks.fec,
    node.checks.signature,
    node.packet.evidence_digest.slice(0, 12),
    node.seq,
  ]),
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
  let last = -1;

  const finish = () => {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    try { response.end(); } catch { /* socket already gone */ }
  };

  try {
    write("mesh", project(await mesh()));
    last = currentSeq();
  } catch (error) {
    write("error", { error: "MESH_FAILED", detail: String(error?.message ?? error) });
    return finish();
  }

  const timer = setInterval(async () => {
    if (closed) return;
    try {
      const seq = currentSeq();
      if (seq !== last) {
        last = seq;
        write("mesh", project(await mesh()));
      }
      response.write(": keep-alive\n\n");
    } catch (error) {
      write("error", { error: "MESH_TICK_FAILED", detail: String(error?.message ?? error) });
    }
  }, TICK_MS / 3);

  request.on("close", finish);
  request.on("error", finish);
  setTimeout(finish, 52000);
}
