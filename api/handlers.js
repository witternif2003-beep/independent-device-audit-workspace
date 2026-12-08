import { handlerBatch, handlerDossier, HANDLER_BATCH_SIZE, HANDLER_VERSION } from "../lib/omega/handlers.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/**
 * /api/handlers?batch=1     first 25 handler records (0001-0025)
 * /api/handlers?batch=3     next slice of the continuous register (0051-0075)
 * /api/handlers?id=H-0001   one handler, same addendum dossier as a field node
 */
export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  const url = new URL(request.url ?? "/", "http://desk.local");
  try {
    const id = url.searchParams.get("id");
    if (id) {
      const serial = Number(String(id).toUpperCase().replace(/^H-/, ""));
      if (!Number.isInteger(serial) || serial < 1) {
        return sendJson(response, 400, {
          error: "HANDLER_ID_REQUIRED",
          detail: "Pass ?id=H-0001 for one handler record, or ?batch=1 for the first 25.",
          handler_version: HANDLER_VERSION,
        });
      }
      const payload = await handlerDossier(serial);
      if (!payload) {
        return sendJson(response, 404, {
          error: "HANDLER_NOT_IN_REGISTER",
          handler_id: `H-${String(serial).padStart(4, "0")}`,
        });
      }
      return sendJson(response, 200, payload);
    }

    const batch = Math.max(1, Math.floor(Number(url.searchParams.get("batch") ?? "1") || 1));
    return sendJson(response, 200, await handlerBatch(batch));
  } catch (error) {
    return sendJson(response, 500, { error: "HANDLERS_FAILED", detail: String(error?.message ?? error) });
  }
}
