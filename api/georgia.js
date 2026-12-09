import { georgiaBatch, georgiaDossier, GEORGIA_ENTITY_TOTAL, GEORGIA_VERSION } from "../lib/omega/georgia.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/**
 * /api/georgia?batch=1     first 25 anomalies (0001-0025), no ceiling
 * /api/georgia?batch=40    anomalies 0976-1000, still appending
 * /api/georgia?id=GA-0001  one addendum dossier, dated on the present day
 */
export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  const url = new URL(request.url ?? "/", "http://desk.local");
  try {
    const id = url.searchParams.get("id");
    if (id) {
      const serial = Number(String(id).toUpperCase().replace(/^GA-/, ""));
      if (!Number.isInteger(serial) || serial < 1) {
        return sendJson(response, 400, {
          error: "ANOMALY_ID_REQUIRED",
          detail: "Pass ?id=GA-0001 for one dossier, or ?batch=1 for the first 25 counties.",
          georgia_version: GEORGIA_VERSION,
        });
      }
      const payload = await georgiaDossier(serial);
      if (!payload) {
        return sendJson(response, 404, {
          error: "ANOMALY_NOT_IN_REGISTER",
          anomaly_id: `GA-${String(serial).padStart(4, "0")}`,
          entity_total: GEORGIA_ENTITY_TOTAL,
          source_ceiling: null,
        });
      }
      return sendJson(response, 200, payload);
    }

    const batch = Math.max(1, Math.floor(Number(url.searchParams.get("batch") ?? "1") || 1));
    return sendJson(response, 200, await georgiaBatch(batch));
  } catch (error) {
    return sendJson(response, 500, { error: "GEORGIA_REGISTER_FAILED", detail: String(error?.message ?? error) });
  }
}
