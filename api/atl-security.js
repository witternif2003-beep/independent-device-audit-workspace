import { atlMeta, ATL_VERSION } from "../lib/omega/atl-security.mjs";
import { liveSnapshot, liveDossier, streamLive, ATL_LIVE_VERSION, ATL_LIVE_NOTE } from "../lib/omega/atl-live.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";
import { warmPublicFeeds } from "../lib/omega/atl-lawful-coverage.mjs";

export const config = { runtime: "nodejs" };

/**
 * ATL live sensor plane.
 *
 * GET /api/atl-security?limit=60   latest live snapshot: clock-derived
 *                                  seq_today, live frames (2 s tick), real
 *                                  sensors, chain verification and the full
 *                                  component-class dossier metadata.
 * GET /api/atl-security?stream=1   server-sent events: `snapshot` on connect,
 *                                  then one `frame` event per 2 s tick plus a
 *                                  keep-alive comment.
 * GET /api/atl-security?id=ATL-LIVE-YYYYMMDD-NNNNN
 *                                  verified dossier for one captured frame.
 *
 * Measured: server process telemetry, public-source reachability, CISA KEV
 * state, and an FEC + ML-DSA-65 + SHA-256 chain. ATL operational systems and
 * behavioral indicators are NOT observed or collected.
 */
export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  const url = new URL(request.url ?? "/", "http://desk.local");
  if (url.searchParams.get("stream") === "1") {
    return streamLive(request, response);
  }
  try {
    const id = url.searchParams.get("id");
    if (id) {
      const payload = liveDossier(id);
      if (!payload) {
        return sendJson(response, 404, {
          error: "ATL_LIVE_FRAME_NOT_IN_WINDOW",
          atl_id: String(id).toUpperCase(),
          atl_version: ATL_VERSION,
          atl_live_version: ATL_LIVE_VERSION,
          note: "Only frames captured by this running instance are kept (about 20 minutes at a 2 s tick). Reload the snapshot for current frames.",
        });
      }
      return sendJson(response, 200, payload);
    }

    const limit = Math.max(1, Math.min(200, Math.floor(Number(url.searchParams.get("limit") ?? "60") || 60)));
    await warmPublicFeeds(2500);
    const snapshot = liveSnapshot(limit);
    const meta = atlMeta();
    return sendJson(response, 200, {
      ...snapshot,
      note: ATL_LIVE_NOTE,
      scope: meta.scope,
      indicator_note: meta.indicator_note,
      grade_legend: meta.grade_legend,
      sources: meta.sources,
      architecture: meta.architecture,
      threat_model: meta.threat_model,
      program: meta.program,
      operator: meta.operator,
      indicators: meta.indicators,
      indicator_count: meta.indicator_count,
      research_plan: [...meta.research_plan, ...snapshot.live_research],
      prompt_coverage: meta.prompt_coverage,
      verification_log: meta.verification_log,
      espionage: meta.espionage,
      live_channels: snapshot.live_channels,
      layer_live: snapshot.layer_live,
      live_research: snapshot.live_research,
    });
  } catch (error) {
    return sendJson(response, 500, {
      error: "ATL_LIVE_FAILED",
      detail: String(error?.message ?? error),
      atl_version: ATL_VERSION,
      atl_live_version: ATL_LIVE_VERSION,
    });
  }
}
