import { georgiaConsumerBatch, georgiaConsumerDossier, georgiaConsumerIds } from "../lib/omega/georgia-consumer.mjs";
import { GC_VERSION } from "../lib/omega/georgia-consumer-data.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/**
 * /api/georgia-consumer?batch=1       records GC-0001..0025, all 159 counties, 3 lanes
 * /api/georgia-consumer?id=GC-0001    one full deep-dive dossier with live authority checks
 */
export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  const url = new URL(request.url ?? "/", "http://desk.local");
  try {
    const id = url.searchParams.get("id");
    if (id) {
      const match = String(id).toUpperCase().match(/^GC-(\\d+)$/);
      const serial = match ? Number(match[1]) : Number(String(id).replace(/^GC-/, ""));
      if (!Number.isInteger(serial) || serial < 1) {
        return sendJson(response, 400, {
          error: "CONSUMER_ID_REQUIRED",
          detail: "Pass ?id=GC-0001 for one dossier, or ?batch=1 for the first 25 records.",
          consumer_version: GC_VERSION,
        });
      }
      const payload = await georgiaConsumerDossier(serial);
      if (!payload) {
        return sendJson(response, 404, {
          error: "CONSUMER_RECORD_NOT_FOUND",
          consumer_id: `GC-${String(serial).padStart(4, "0")}`,
          consumer_version: GC_VERSION,
        });
      }
      return sendJson(response, 200, payload);
    }
    const batch = Math.max(1, Math.floor(Number(url.searchParams.get("batch") ?? "1") || 1));
    return sendJson(response, 200, await georgiaConsumerBatch(batch));
  } catch (error) {
    return sendJson(response, 500, {
      error: "GEORGIA_CONSUMER_REGISTER_FAILED",
      detail: String(error?.message ?? error),
      consumer_version: GC_VERSION,
      ids: georgiaConsumerIds(),
    });
  }
}
