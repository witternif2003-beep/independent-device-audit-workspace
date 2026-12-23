import { whitehouseRecordsBatch, whitehouseRecordDossier, whitehouseRecordIds, WH_VERSION } from "../lib/omega/whitehouse-records.mjs";
import { sendJson, methodNotAllowed } from "../lib/omega/http.mjs";

export const config = { runtime: "nodejs" };

/**
 * /api/whitehouse-records?batch=1     records WH-0001.. (25 per batch), plus
 *                                     indicators, crosswalk, research plan and
 *                                     live official-page checks.
 * /api/whitehouse-records?id=WH-0001  one full addendum dossier with all 20
 *                                     qualitative indicator rows.
 */
export default async function handler(request, response) {
  if (request.method !== "GET") return methodNotAllowed(response, ["GET"]);
  const url = new URL(request.url ?? "/", "http://desk.local");
  try {
    const id = url.searchParams.get("id");
    if (id) {
      const payload = await whitehouseRecordDossier(id);
      if (!payload) {
        return sendJson(response, 404, {
          error: "WHITEHOUSE_RECORD_NOT_FOUND",
          whitehouse_id: String(id).toUpperCase(),
          whitehouse_version: WH_VERSION,
          ids: whitehouseRecordIds(),
        });
      }
      return sendJson(response, 200, payload);
    }
    const batch = Math.max(1, Math.floor(Number(url.searchParams.get("batch") ?? "1") || 1));
    return sendJson(response, 200, await whitehouseRecordsBatch(batch));
  } catch (error) {
    return sendJson(response, 500, {
      error: "WHITEHOUSE_RECORDS_FAILED",
      detail: String(error?.message ?? error),
      whitehouse_version: WH_VERSION,
      ids: whitehouseRecordIds(),
    });
  }
}
