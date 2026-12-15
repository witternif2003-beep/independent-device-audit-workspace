import { stateUndercoverBatch, stateUndercoverDossier, stateMetaList } from "../lib/omega/state-undercover.mjs";
import { STATE_VERSION } from "../lib/omega/us-state-dossier.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/**
 * /api/state-undercover?state=AL&batch=1        records UC-AL-0001..0025, all counties, no ceiling
 * /api/state-undercover?state=AL&id=UC-AL-0001  one state addendum dossier, dated today
 * States: AL, TN, NC, SC, TX, FL (Georgia uses /api/georgia-undercover).
 */
export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  const url = new URL(request.url ?? "/", "http://desk.local");
  try {
    const code = String(url.searchParams.get("state") ?? "").toUpperCase();
    if (!code) {
      return sendJson(response, 400, {
        error: "STATE_REQUIRED",
        detail: "Pass ?state=AL&batch=1 for the register, or ?state=AL&id=UC-AL-0001 for one dossier.",
        states: stateMetaList(),
        state_version: STATE_VERSION,
      });
    }
    const id = url.searchParams.get("id");
    if (id) {
      const match = String(id).toUpperCase().match(/^UC-([A-Z]{2})-(\d+)$/);
      const serial = match ? Number(match[2]) : Number(String(id).replace(/^UC-/, ""));
      if (match && match[1] !== code) {
        return sendJson(response, 400, {
          error: "STATE_ID_MISMATCH",
          detail: `Anomaly ${id} belongs to ${match[1]}, not ${code}.`,
          state_version: STATE_VERSION,
        });
      }
      if (!Number.isInteger(serial) || serial < 1) {
        return sendJson(response, 400, {
          error: "ANOMALY_ID_REQUIRED",
          detail: `Pass ?state=${code}&id=UC-${code}-0001 for one dossier, or ?state=${code}&batch=1.`,
          state_version: STATE_VERSION,
        });
      }
      const payload = await stateUndercoverDossier(code, serial);
      if (!payload) {
        return sendJson(response, 404, {
          error: "STATE_NOT_IN_REGISTER",
          state: code,
          states: stateMetaList(),
          state_version: STATE_VERSION,
        });
      }
      return sendJson(response, 200, payload);
    }
    const batch = Math.max(1, Math.floor(Number(url.searchParams.get("batch") ?? "1") || 1));
    const payload = await stateUndercoverBatch(code, batch);
    if (!payload) {
      return sendJson(response, 404, {
        error: "STATE_NOT_IN_REGISTER",
        state: code,
        states: stateMetaList(),
        state_version: STATE_VERSION,
      });
    }
    return sendJson(response, 200, payload);
  } catch (error) {
    return sendJson(response, 500, { error: "STATE_UNDERCOVER_REGISTER_FAILED", detail: String(error?.message ?? error) });
  }
}
