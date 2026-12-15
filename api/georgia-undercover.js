import { georgiaUndercoverBatch, georgiaUndercoverDossier } from "../lib/omega/gu-register.mjs";
import { GU_VERSION } from "../lib/omega/gu-model.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/**
 * /api/georgia-undercover?batch=1     records 0001-0025, all 159 counties, no ceiling
 * /api/georgia-undercover?batch=40    records 0976-1000, still appending
 * /api/georgia-undercover?id=UC-0001  one deep-dive undercover dossier, dated today
 */
export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  const url = new URL(request.url ?? "/", "http://desk.local");
  try {
    const id = url.searchParams.get("id");
    if (id) {
      const serial = Number(String(id).toUpperCase().replace(/^UC-/, ""));
      if (!Number.isInteger(serial) || serial < 1) {
        return sendJson(response, 400, {
          error: "ANOMALY_ID_REQUIRED",
          detail: "Pass ?id=UC-0001 for one undercover dossier, or ?batch=1 for the first 25 records.",
          undercover_version: GU_VERSION,
        });
      }
      const payload = await georgiaUndercoverDossier(serial);
      if (!payload) {
        return sendJson(response, 404, {
          error: "ANOMALY_NOT_IN_REGISTER",
          anomaly_id: `UC-${String(serial).padStart(4, "0")}`,
          county_total: 159,
          source_ceiling: null,
        });
      }
      return sendJson(response, 200, payload);
    }

    const batch = Math.max(1, Math.floor(Number(url.searchParams.get("batch") ?? "1") || 1));
    return sendJson(response, 200, await georgiaUndercoverBatch(batch));
  } catch (error) {
    return sendJson(response, 500, { error: "GEORGIA_UNDERCOVER_REGISTER_FAILED", detail: String(error?.message ?? error) });
  }
}
